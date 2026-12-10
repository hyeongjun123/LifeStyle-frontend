// 올릴 수 있는 사진 (백엔드 설정과 같다: JPG·PNG·WEBP, 한 장에 10MB)
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const IMAGE_MAX = 10 * 1024 * 1024

export const isAllowedImage = (file) => IMAGE_TYPES.includes(file.type) && file.size <= IMAGE_MAX
/** 같은 파일을 두 번 골랐는지 알아보는 값 */
export const fileKey = (file) => `${file.name}-${file.size}-${file.lastModified}`

/**
 * 고른 파일 중 더 넣을 수 있는 사진만 추린다.
 * @param {File[]} files 방금 고른 파일
 * @param {string[]} usedKeys 이미 넣은 사진의 fileKey
 * @param {number} room 더 넣을 수 있는 장수
 */
export function pickImages(files, usedKeys, room) {
  const allowed = files.filter(isAllowedImage)
  const used = new Set(usedKeys)
  const fresh = allowed.filter((f) => { const k = fileKey(f); if (used.has(k)) return false; used.add(k); return true })
  const messages = []
  if (allowed.length < files.length) messages.push('JPG·PNG·WEBP, 10MB 이하 사진만 올릴 수 있어요.')
  if (fresh.length < allowed.length) messages.push('이미 넣은 사진은 한 번만 올려요.')
  if (fresh.length > room) messages.push(`사진은 ${room > 0 ? `${room}장만 더` : '더 이상'} 올릴 수 ${room > 0 ? '있어요' : '없어요'}.`)
  return { images: fresh.slice(0, Math.max(0, room)), message: messages.join(' ') }
}
