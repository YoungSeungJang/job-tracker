import type { Posting } from '@/types'
import { storedFileSchema } from './schemas'

export const STORAGE_KEY = 'job-tracker.postings.v1'
const BACKUP_PREFIX = 'job-tracker.postings.backup.'
const SCHEMA_VERSION = 1

export interface LoadResult {
  postings: Posting[]
  error: string | null
}

export type SaveResult = { ok: true } | { ok: false; message: string }

function getStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** 저장된 문자열을 공고 목록으로 바꾼다. 형식이 손상되었으면 null. */
export function parseStoredValue(raw: string | null): Posting[] | null {
  if (!raw) return []
  try {
    const result = storedFileSchema.safeParse(JSON.parse(raw))
    return result.success ? result.data.postings : null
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

  const postings = parseStoredValue(raw)
  if (postings) return { postings, error: null }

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
