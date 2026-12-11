/** useAdminAction의 결과 안내 */
export function ActionNotice({ notice }) {
  if (!notice.text) return null
  return <p className={`notice${notice.error ? ' notice-error' : ''}`} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>
}
