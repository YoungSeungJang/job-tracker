import { HttpException } from '@nestjs/common'

/**
 * 화면이 구분해서 처리하는 오류 코드. 응답 본문은 { statusCode, code, message, ... } 형식이다.
 * - unauthenticated: 로그인이 없거나 만료됨 → 로그인 화면
 * - forbidden_origin: 변경 요청의 출처가 화면 주소와 다름(CSRF 방어)
 * - invalid_input: 입력 형식 오류(issues에 항목별 이유)
 * - not_found: 없는 기록. 다른 사용자의 기록도 같은 응답이다.
 * - version_conflict: 다른 곳에서 먼저 저장됨. posting에 서버의 최신 기록
 * - id_conflict: 이미 쓰이는 식별자
 */
export type ErrorCode = 'unauthenticated' | 'forbidden_origin' | 'invalid_input' | 'not_found' | 'version_conflict' | 'id_conflict'

export function apiError(status: number, code: ErrorCode, message: string, extra: Record<string, unknown> = {}): HttpException {
  return new HttpException({ statusCode: status, code, message, ...extra }, status)
}

export const notFound = () => apiError(404, 'not_found', '공고를 찾을 수 없습니다.')
