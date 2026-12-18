import { useEffect } from 'react'

/**
 * 다시 받을 수 없는 결과를 들고 있을 때 화면을 떠나기 전에 묻는다.
 * 새로고침·창 닫기는 브라우저 기본 확인 창, 화면 안 링크는 confirm으로 묻는다.
 * (브라우저 뒤로 가기는 지금 라우터 구성(BrowserRouter)으로는 막을 수 없다.)
 */
export function useLeaveWarning(active, message) {
  useEffect(() => {
    if (!active) return undefined
    const beforeUnload = (e) => { e.preventDefault(); e.returnValue = '' }
    const click = (e) => {
      const link = e.target.closest?.('a[href]')
      if (!link || link.target === '_blank' || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      const url = new URL(link.href, window.location.href)
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.hash)) return
      if (!window.confirm(message)) { e.preventDefault(); e.stopPropagation() }
    }
    window.addEventListener('beforeunload', beforeUnload)
    document.addEventListener('click', click, true) // 라우터 링크보다 먼저 묻는다
    return () => { window.removeEventListener('beforeunload', beforeUnload); document.removeEventListener('click', click, true) }
  }, [active, message])
}
