import { describe, expect, it } from 'vitest'
import { canFit, outfitText, parseOutfit, slotOf, fittingPath, wearColors, wearOptionId } from './fittingSlots.js'

// 샘플 상품: a050·a044 니트(상의), a048 아우터, a030 데님(하의), f014 가구
const idsOf = (text) => outfitText(parseOutfit(text))

describe('가상 피팅 옷 조합', () => {
  it('옷 종류로 자리를 찾는다', () => {
    expect(slotOf('니트').key).toBe('top')
    expect(slotOf('아우터').key).toBe('outer')
    expect(slotOf('데님').key).toBe('bottom')
    expect(slotOf('소파')).toBeNull()
  })

  it('고른 순서와 관계없이 상의, 아우터, 하의 순서로 놓는다', () => {
    expect(idsOf('a030,a050,a048')).toBe('a050,a048,a030')
  })

  it('같은 자리에 두 벌이면 나중에 고른 옷만 남는다', () => {
    expect(idsOf('a050,a030,a044')).toBe('a044,a030')
  })

  it('가구와 없는 상품은 뺀다', () => {
    expect(idsOf('f014,a050,zzz')).toBe('a050')
  })

  it('고른 옷이 없으면 빈 목록이다', () => {
    expect(parseOutfit(undefined)).toEqual([])
    expect(parseOutfit('')).toEqual([])
  })

  it('피팅용 사진이 없는 옷은 입어 볼 수 없다', () => {
    expect(canFit({ category: 'clothes', type: '니트', canTry: true })).toBe(true)
    expect(canFit({ category: 'clothes', type: '니트', canTry: false })).toBe(false)
  })
})

describe('입어 볼 색상', () => {
  const shirt = {
    id: 1057, imageUrl: '/blue.jpg', colorImages: { 네이비: '/navy.jpg' },
    options: [{ optionId: 1, color: '블루' }, { optionId: 2, color: '네이비' }, { optionId: 3, color: '네이비' }],
  }
  const pants = { id: 30, imageUrl: '/p.jpg', options: [{ optionId: 9, color: '블랙' }] }

  it('주소의 색상으로 사진과 요청할 옵션을 정하고, 다시 같은 주소를 만든다', () => {
    const outfit = wearColors([shirt, pants], ['1057:네이비'])
    expect(outfit.map((p) => p.imageUrl)).toEqual(['/navy.jpg', '/p.jpg'])
    expect(outfit.map(wearOptionId)).toEqual([2, 9])
    const [path, query] = fittingPath(outfit).split('?')
    expect(path).toBe('/fitting/1057,30')
    expect(new URLSearchParams(query).getAll('color')).toEqual(['1057:네이비'])
  })

  it('색상이 없거나 틀리면 첫 색상으로 입는다', () => {
    expect(wearColors([shirt], []).map(wearOptionId)).toEqual([1])
    expect(wearColors([shirt], ['1057:없는색', '이상한값']).map(wearOptionId)).toEqual([1])
  })
})
