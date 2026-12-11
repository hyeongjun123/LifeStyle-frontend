import { useRef, useState } from 'react'

function failureText(error, messages) {
  if (error.status === 0 || error.status >= 500) return '처리 결과를 확인하지 못했어요. 잠시 후 다시 확인해 주세요.'
  return messages[error.code] ?? error.errors?.[0]?.message ?? error.message
}

/**
 * 관리자 화면에서 무언가를 바꾸는 요청. 빠르게 두 번 눌러도 한 번만 보내고, 결과를 notice에 담는다.
 * 바뀐 뒤(또는 다른 곳에서 먼저 바뀌어 실패했을 때) version이 올라가므로, 조회 조건에 넣어 두면 새로 불러온다.
 * @param {Record<string, string>} [messages] 서버 문구 대신 쓸 글자 { 오류 코드: 글자 }
 */
export function useAdminAction(messages = {}) {
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState({ text: '' })
  const sending = useRef(false)
  // okText는 글자, 또는 결과를 받아 글자를 만드는 함수. 성공하면 true
  const run = async (send, okText) => {
    if (sending.current) return false
    sending.current = true
    try {
      const result = await send()
      setNotice({ text: typeof okText === 'function' ? okText(result) : okText })
      setVersion((v) => v + 1)
      return true
    } catch (error) {
      setNotice({ text: failureText(error, messages), error: true })
      if ([404, 409].includes(error.status)) setVersion((v) => v + 1)
      return false
    } finally {
      sending.current = false
    }
  }
  return { version, notice, clearNotice: () => setNotice({ text: '' }), run }
}
