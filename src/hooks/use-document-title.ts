import { useEffect } from 'react'

export const APP_NAME = '취업 준비 현황'

/** 화면마다 브라우저 탭 제목을 바꾼다 */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])
}
