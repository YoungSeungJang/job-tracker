import type {
  ApplicationStatus,
  InterviewRound,
  Posting,
  QuestionNote,
  Requirement,
  RequirementKind,
  Stage,
  StageResult,
} from './types'
import { createId, isValidDateString, nowIso, toSafeHttpUrl } from './utils'

export const STORAGE_KEY = 'job-tracker.postings.v1'
const BACKUP_PREFIX = 'job-tracker.postings.backup.'
const SCHEMA_VERSION = 1

export interface LoadResult {
  postings: Posting[]
  error: string | null
}

export type SaveResult = { ok: true } | { ok: false; message: string }

/* ───────── 정규화: 저장소에서 읽은 값은 신뢰하지 않는다 ───────── */

type Raw = Record<string, unknown>

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function str(value: unknown, max = 5000): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function dateStr(value: unknown): string {
  const text = str(value, 10)
  return isValidDateString(text) ? text : ''
}

function idStr(value: unknown): string {
  const text = str(value, 64)
  return text || createId()
}

function list<T>(value: unknown, map: (item: Raw) => T | null): T[] {
  if (!Array.isArray(value)) return []
  const out: T[] = []
  for (const item of value) {
    if (!isRecord(item)) continue
    const mapped = map(item)
    if (mapped) out.push(mapped)
  }
  return out
}

const STATUSES: readonly ApplicationStatus[] = ['planned', 'applied', 'closed']
const RESULTS: readonly StageResult[] = ['pending', 'passed', 'failed']
const KINDS: readonly RequirementKind[] = ['qualification', 'preferred', 'competency', 'duty']

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return options.includes(value as T) ? (value as T) : fallback
}

function normalizeStage(raw: Raw): Stage | null {
  const name = str(raw.name, 100).trim()
  if (!name) return null
  return {
    id: idStr(raw.id),
    name,
    date: dateStr(raw.date),
    result: oneOf(raw.result, RESULTS, 'pending'),
  }
}

function normalizeRequirement(raw: Raw): Requirement | null {
  const text = str(raw.text).trim()
  if (!text) return null
  return {
    id: idStr(raw.id),
    kind: oneOf(raw.kind, KINDS, 'qualification'),
    text,
    experience: str(raw.experience),
  }
}

function normalizeQuestion(raw: Raw): QuestionNote | null {
  const question = str(raw.question).trim()
  if (!question) return null
  return { id: idStr(raw.id), question, note: str(raw.note) }
}

function normalizeRound(raw: Raw): InterviewRound | null {
  const name = str(raw.name, 100).trim()
  if (!name) return null
  return {
    id: idStr(raw.id),
    name,
    date: dateStr(raw.date),
    questions: list(raw.questions, normalizeQuestion),
  }
}

function normalizePosting(raw: Raw): Posting | null {
  const company = str(raw.company, 100).trim()
  const role = str(raw.role, 100).trim()
  if (!company || !role) return null
  const created = str(raw.createdAt, 40) || nowIso()
  return {
    id: idStr(raw.id),
    company,
    role,
    url: toSafeHttpUrl(str(raw.url, 2000)) ?? '',
    deadline: dateStr(raw.deadline),
    status: oneOf(raw.status, STATUSES, 'planned'),
    stages: list(raw.stages, normalizeStage),
    requirements: list(raw.requirements, normalizeRequirement),
    expectedQuestions: list(raw.expectedQuestions, normalizeQuestion),
    interviews: list(raw.interviews, normalizeRound),
    isSample: raw.isSample === true,
    createdAt: created,
    updatedAt: str(raw.updatedAt, 40) || created,
  }
}

/* ───────── 읽기 / 쓰기 ───────── */

function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function loadPostings(): LoadResult {
  const storage = getStorage()
  if (!storage) {
    return {
      postings: [],
      error:
        '이 브라우저에서 저장 공간을 사용할 수 없습니다. 개인 정보 보호 모드나 사이트 데이터 차단 설정을 확인해 주세요. 지금 입력한 내용은 새로고침하면 사라집니다.',
    }
  }

  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return {
      postings: [],
      error: '저장된 기록을 읽지 못했습니다. 브라우저의 사이트 데이터 설정을 확인한 뒤 새로고침해 주세요.',
    }
  }
  if (!raw) return { postings: [], error: null }

  try {
    const parsed: unknown = JSON.parse(raw)
    const items = isRecord(parsed) ? parsed.postings : null
    if (!Array.isArray(items)) throw new Error('invalid shape')
    return { postings: list(items, normalizePosting), error: null }
  } catch {
    const backupKey = `${BACKUP_PREFIX}${Date.now()}`
    let backedUp = false
    try {
      storage.setItem(backupKey, raw)
      backedUp = true
    } catch {
      backedUp = false
    }
    return {
      postings: [],
      error: backedUp
        ? `저장된 기록의 형식이 손상되어 빈 목록으로 시작합니다. 원래 데이터는 브라우저 저장소의 ${backupKey} 항목에 백업했습니다.`
        : '저장된 기록의 형식이 손상되어 빈 목록으로 시작합니다. 원래 데이터를 백업하지 못했으니 새 기록을 저장하기 전에 브라우저 저장 공간을 확인해 주세요.',
    }
  }
}

export function savePostings(postings: Posting[]): SaveResult {
  const storage = getStorage()
  if (!storage) {
    return {
      ok: false,
      message: '브라우저 저장 공간을 사용할 수 없어 변경 사항을 저장하지 못했습니다. 새로고침하면 이번 변경이 사라집니다.',
    }
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: SCHEMA_VERSION, postings }))
    return { ok: true }
  } catch (error) {
    const quota = error instanceof DOMException && error.name === 'QuotaExceededError'
    return {
      ok: false,
      message: quota
        ? '브라우저 저장 공간이 가득 차서 저장하지 못했습니다. 사용하지 않는 공고나 긴 메모를 정리한 뒤 다시 저장해 주세요.'
        : '변경 사항을 저장하지 못했습니다. 잠시 후 다시 저장을 눌러 주세요.',
    }
  }
}

/** 다른 탭에서 저장한 값을 다시 읽을 때 사용 */
export function parseStoredValue(raw: string | null): Posting[] | null {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    const items = isRecord(parsed) ? parsed.postings : null
    return Array.isArray(items) ? list(items, normalizePosting) : null
  } catch {
    return null
  }
}
