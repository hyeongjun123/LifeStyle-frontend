import { useEffect } from 'react'

const SITE = 'FORM & ROOM'
const DEFAULT_TITLE = `${SITE} — 의류와 가구` // index.html의 <title>과 같은 글자

/** 브라우저 탭 제목. 제목이 없으면 사이트 기본 제목을 쓴다. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : DEFAULT_TITLE
    return () => { document.title = DEFAULT_TITLE }
  }, [title])
}
