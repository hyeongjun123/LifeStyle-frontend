import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const RESTORE_WAIT_MS = 3000
const positions = new Map() // 방문 기록(location.key)마다 보던 위치

/**
 * 새 화면으로 가면 맨 위에서 시작하고, 뒤로·앞으로 가면 보던 위치로 돌아간다.
 * 같은 화면에서 ?status= 같은 조건만 바뀌면 위치를 그대로 둔다.
 * 주소의 #만 바뀌면(리뷰로 가기 같은 페이지 안 링크) 브라우저가 그 자리로 가게 두고 되돌리지 않는다.
 */
export function useScrollPosition() {
  const { key, pathname, search, hash } = useLocation()
  const type = useNavigationType()
  const shownPath = useRef(null)
  const shownPage = useRef(null) // # 앞까지의 주소
  // 라우터를 거치지 않은 방문 기록(주소창으로 연 첫 화면, # 링크)은 모두 key가 'default'라 서로 덮어쓴다. 주소로 구분한다
  const place = key === 'default' ? `default:${pathname}${search}${hash}` : key

  // 이동할 때 브라우저가 먼저 움직이지 않게 한다. 새로고침은 브라우저에 맡긴다.
  useEffect(() => {
    const manual = () => { window.history.scrollRestoration = 'manual' }
    const auto = () => { window.history.scrollRestoration = 'auto' }
    manual()
    window.addEventListener('pagehide', auto)
    window.addEventListener('pageshow', manual)
    return () => { auto(); window.removeEventListener('pagehide', auto); window.removeEventListener('pageshow', manual) }
  }, [])

  useLayoutEffect(() => {
    const first = shownPath.current === null
    const samePath = shownPath.current === pathname
    const hashOnly = shownPage.current === pathname + search && Boolean(hash)
    shownPath.current = pathname
    shownPage.current = pathname + search

    let restoring = false
    const save = () => { if (!restoring) positions.set(place, window.scrollY) }
    window.addEventListener('scroll', save, { passive: true })
    const stopSaving = () => window.removeEventListener('scroll', save)

    if (hashOnly && type !== 'POP') return stopSaving // 페이지 안 링크: 브라우저가 그 자리로 간다
    const target = type === 'POP' && !(hashOnly && !positions.has(place)) ? positions.get(place) : undefined
    if (target === undefined) {
      if (!first && !samePath) window.scrollTo(0, 0)
      return stopSaving
    }

    // 상품을 불러오는 동안은 화면이 짧아 내려갈 수 없다. 길어질 때마다 다시 맞추고, 사용자가 움직이면 멈춘다.
    restoring = true
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    const observer = new ResizeObserver(() => restore())
    const stop = () => {
      if (!restoring) return
      restoring = false
      observer.disconnect()
      clearTimeout(timer)
      inputs.forEach((name) => window.removeEventListener(name, stop))
    }
    const restore = () => {
      window.scrollTo(0, target)
      if (Math.abs(window.scrollY - target) < 2) stop()
    }
    const timer = setTimeout(stop, RESTORE_WAIT_MS)
    inputs.forEach((name) => window.addEventListener(name, stop, { passive: true }))
    observer.observe(document.body)
    restore()
    return () => { stop(); stopSaving() }
  }, [key, place, pathname, search, hash, type])
}
