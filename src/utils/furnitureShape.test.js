import { describe, expect, it } from 'vitest'
import { furnitureBounds, furnitureColors, furnitureShape } from './furnitureShape.js'

const make = (type, name, width, depth, height) => furnitureShape({ type, name, width, depth, height })
const tones = (parts) => new Set(parts.map((p) => p.tone))

describe('종류별 가구 모양', () => {
  it.each([
    ['소파', '그레이 3인용 패브릭 소파', 2200, 900, 800], ['소파', '차콜 패브릭 코너 소파', 2800, 1600, 780], ['소파', '올리브 벨벳 쉘 소파', 1600, 850, 800],
    ['소파', '월넛 프레임 린넨 2인 소파', 1450, 800, 820], ['소파', '모카 볼스터 데이베드 소파', 1950, 850, 650],
    ['테이블', '오크 원목 4인 식탁', 1400, 800, 740], ['테이블', '오크 원형 2인 식탁', 800, 800, 740], ['테이블', '체리우드 네스팅 테이블', 450, 450, 550],
    ['테이블', '올리브 원형 트레이 테이블', 450, 450, 550], ['테이블', '월넛 책상 서랍장', 1200, 600, 740],
    ['수납장', '월넛 3단 원목 서랍장', 800, 450, 750], ['수납장', '오크 코너 선반', 450, 450, 1000], ['수납장', '샌드 메탈 미니 트롤리', 450, 350, 850],
    ['침대', '샌드 패브릭 헤드보드 침대', 1600, 2200, 1100], ['침대', '오크 캐노피 퀸 침대', 1640, 2120, 2000], ['침대', '애쉬 마루형 로우 침대', 1900, 2250, 650],
    ['의자', '오크 원형 스툴', 350, 350, 450], ['의자', '블랙 가죽 캔틸레버 의자', 480, 560, 820], ['의자', '카멜 캔버스 슬링 체어', 650, 750, 780],
    ['의자', '처음 보는 이름', 500, 500, 800],
  ])('%s(%s)는 실제 규격과 크기가 같고 바닥 한가운데에 놓인다', (type, name, w, d, h) => {
    const parts = make(type, name, w, d, h)
    const [min, max] = furnitureBounds(parts)
    const expected = [[-w / 2, 0, -d / 2], [w / 2, h, d / 2]]
    ;[min, max].forEach((corner, i) => corner.forEach((v, axis) => expect(Math.abs(v - expected[i][axis])).toBeLessThan(5)))
    expect(parts.flatMap((p) => p.size ?? [p.r, p.r2]).every((n) => n > 0)).toBe(true)
  })

  it('이름에 든 단 수만큼 서랍을 만든다', () => {
    const handles = (name) => make('수납장', name, 800, 450, 900).filter((p) => p.tone === 'handle').length
    expect(handles('월넛 3단 원목 서랍장')).toBe(3)
    expect(handles('미스트 블루 4단 서랍장')).toBe(4)
  })
  it('유리 가구에는 유리 부품이 있다', () => {
    expect(tones(make('수납장', '오크 유리 진열장', 600, 380, 1800))).toContain('glass')
    expect(tones(make('테이블', '스모크 유리 소파 테이블', 1100, 550, 400))).toContain('glass')
  })
  it('모르는 종류이거나 규격이 없으면 모양을 만들지 않는다', () => {
    expect(make('조명', '원형 조명', 300, 300, 300)).toBeNull()
    expect(make('소파', '소파', null, 900, 800)).toBeNull()
    expect(make('constructor', '소파', 900, 900, 800)).toBeNull()
  })
})

describe('가구 색', () => {
  const main = (type, name, label) => furnitureColors({ type, name, label }).main
  it('나무 가구는 나무 이름을, 천 가구는 색 이름을 쓴다', () => {
    expect(main('침대', '브라운 리브드 헤드보드 침대', '월넛 브라운')).toBe(main('테이블', '월넛 데스크', '월넛'))
    expect(main('침대', '딥그린 패브릭 헤드보드 침대', '딥 그린 / 퀸')).not.toBe(main('침대', '네이비 패브릭 수납 침대', '네이비'))
    expect(main('수납장', '협탁', '화이트 오크')).not.toBe(main('수납장', '서랍장', '화이트'))
  })
  it('옵션 색을 상품 이름보다 먼저 보고, 쓰인 재질에는 모두 색이 있다', () => {
    expect(main('소파', '그레이 소파', '블랙')).toBe(main('소파', '소파', '블랙'))
    const colors = furnitureColors({ type: '의자', name: '메쉬 데스크 체어', label: null })
    for (const p of make('의자', '메쉬 데스크 체어', 640, 620, 1000)) expect(colors[p.tone]).toMatch(/^#/)
  })
})
