import { describe, expect, it } from 'vitest'
import { colorsOf, firstPick, optionsOfColor, pickColor, sizesOf } from './productOptions.js'

const make = (optionId, color, size, stock = 5) => ({ optionId, color, size, stock })
const shirt = [make(1, '블루', 'S'), make(2, '블루', 'M', 0), make(3, '다크 레드', 'S'), make(4, '다크 레드', 'M'), make(5, '블랙', 'S', 0), make(6, '블랙', 'M', 0)]

describe('색상과 사이즈 고르기', () => {
  it('색상을 한 번씩만 보여 주고, 모두 품절인 색상을 표시한다', () => {
    expect(colorsOf(shirt)).toEqual([{ name: '블루', soldOut: false }, { name: '다크 레드', soldOut: false }, { name: '블랙', soldOut: true }])
    expect(sizesOf(shirt)).toEqual(['S', 'M'])
  })

  it('고른 색상의 사이즈만 보여 준다', () => {
    expect(optionsOfColor(shirt, '다크 레드').map((o) => o.optionId)).toEqual([3, 4])
  })

  it('색상이 하나거나 색상 정보가 없으면 모든 옵션을 보여 준다', () => {
    const table = [{ optionId: 1, label: '800' }, { optionId: 2, label: '1000' }]
    expect(optionsOfColor(table, '')).toEqual(table)
    expect(firstPick(table)).toEqual({ color: '', optionId: '' })
  })

  it('색상을 바꿔도 같은 사이즈가 있으면 이어 가고, 품절이면 다시 고르게 한다', () => {
    expect(pickColor(shirt, '다크 레드', 1)).toEqual({ color: '다크 레드', optionId: 3 })
    expect(pickColor(shirt, '블루', 4)).toEqual({ color: '블루', optionId: '' })
  })

  it('색상마다 옵션이 하나면(가구) 색상만 골라도 된다', () => {
    const sofa = [make(1, '그레이', null), make(2, '베이지', null)]
    expect(pickColor(sofa, '베이지', 1)).toEqual({ color: '베이지', optionId: 2 })
  })

  it('처음에는 목록에서 고른 색상, 없거나 품절이면 살 수 있는 첫 색상', () => {
    expect(firstPick(shirt, ['레드']).color).toBe('다크 레드')
    expect(firstPick([make(1, '오프 화이트', 'S'), make(2, '화이트', 'S')], ['화이트']).color).toBe('화이트') // 이름이 똑같은 색상 먼저
    expect(firstPick(shirt, ['블랙']).color).toBe('블루')
    expect(firstPick(shirt)).toEqual({ color: '블루', optionId: '' })
    expect(firstPick([])).toEqual({ color: '', optionId: '' })
  })
})
