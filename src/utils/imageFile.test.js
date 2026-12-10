import { describe, expect, it } from 'vitest'
import { fileKey, IMAGE_MAX, pickImages } from './imageFile.js'

const file = (name, changes) => ({ name, type: 'image/jpeg', size: 1000, lastModified: 1, ...changes })
const namesOf = (result) => result.images.map((f) => f.name)

describe('올릴 사진 고르기', () => {
  it('JPG·PNG·WEBP는 모두 넣는다', () => {
    const result = pickImages([file('a.jpg'), file('b.png', { type: 'image/png' }), file('c.webp', { type: 'image/webp' })], [], 3)
    expect(namesOf(result)).toEqual(['a.jpg', 'b.png', 'c.webp'])
    expect(result.message).toBe('')
  })

  it('다른 형식과 10MB를 넘는 사진은 빼고 알려 준다', () => {
    const result = pickImages([file('a.gif', { type: 'image/gif' }), file('big.jpg', { size: IMAGE_MAX + 1 }), file('ok.jpg', { size: IMAGE_MAX })], [], 3)
    expect(namesOf(result)).toEqual(['ok.jpg'])
    expect(result.message).toContain('10MB 이하')
  })

  it('이미 넣은 사진과 같은 파일은 다시 넣지 않는다', () => {
    const photo = file('a.jpg')
    expect(namesOf(pickImages([photo], [fileKey(photo)], 2))).toEqual([])
    expect(namesOf(pickImages([photo, photo], [], 3))).toEqual(['a.jpg'])
  })

  it('이름만 같고 내용이 다른 사진은 넣는다', () => {
    expect(namesOf(pickImages([file('a.jpg', { size: 2000 })], [fileKey(file('a.jpg'))], 2))).toEqual(['a.jpg'])
  })

  it('남은 자리만큼만 넣는다', () => {
    const result = pickImages([file('a.jpg'), file('b.jpg')], [], 1)
    expect(namesOf(result)).toEqual(['a.jpg'])
    expect(result.message).toBe('사진은 1장만 더 올릴 수 있어요.')
  })
})
