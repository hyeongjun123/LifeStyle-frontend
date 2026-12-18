import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

// 3D 방의 바닥·벽 무늬를 그림 파일 없이 캔버스로 그린다. 한 장을 실제 크기(TILE_M)로 보고 방 크기만큼 반복한다.
// 무늬는 고정된 씨앗값으로 만들어서 열 때마다 같은 모양이다.
export const FLOOR_TILE_M = 1.2 // 마루 한 장 = 1.2m × 1.2m
export const WALL_TILE_M = 1

const PX = 1024
const PLANK_MM = 150 // 마루판 폭
const PLANK_LENGTHS = [600, 900, 1200] // 마루판 길이

// 같은 씨앗이면 같은 수열을 주는 간단한 난수
function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

function canvas() {
  const c = document.createElement('canvas')
  c.width = PX
  c.height = PX
  return c
}

function toTexture(c, repeatX, repeatY, anisotropy) {
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  t.repeat.set(repeatX, repeatY)
  t.anisotropy = anisotropy
  return t
}

// 판마다 색이 조금씩 다른 원목 마루. 판은 가로(x) 방향으로 놓는다
export function floorTexture(widthM, depthM, anisotropy = 1) {
  const c = canvas()
  const g = c.getContext('2d')
  const random = seeded(7)
  const pxPerMm = PX / (FLOOR_TILE_M * 1000)
  const rowPx = PLANK_MM * pxPerMm
  const rows = Math.round(PX / rowPx)

  for (let row = 0; row < rows; row++) {
    const y = row * rowPx
    // 줄마다 시작점을 어긋나게 하고, 캔버스 끝에서 이어지도록 한 바퀴 돌아서 그린다
    let x = -random() * PX
    while (x < PX) {
      const length = PLANK_LENGTHS[Math.floor(random() * PLANK_LENGTHS.length)] * pxPerMm
      const light = 53 + random() * 5
      const plank = `hsl(${31 + random() * 3}, ${30 + random() * 5}%, ${light}%)`
      for (const shift of [0, PX]) drawPlank(g, x - shift, y, length, rowPx, plank, light, random)
      x += length
    }
  }
  return toTexture(c, widthM / FLOOR_TILE_M, depthM / FLOOR_TILE_M, anisotropy)
}

function drawPlank(g, x, y, length, height, color, light, random) {
  g.fillStyle = color
  g.fillRect(x, y, length, height)
  // 결: 판을 따라 흐르는 가는 줄
  for (let i = 0; i < 9; i++) {
    const lineY = y + random() * height
    g.strokeStyle = `hsla(28, 40%, ${light - 12 - random() * 8}%, ${0.12 + random() * 0.14})`
    g.lineWidth = 0.6 + random() * 1.2
    g.beginPath()
    g.moveTo(x, lineY)
    g.bezierCurveTo(x + length * 0.33, lineY + (random() - 0.5) * 6, x + length * 0.66, lineY + (random() - 0.5) * 6, x + length, lineY)
    g.stroke()
  }
  // 판 사이 이음매
  g.fillStyle = 'rgba(70, 45, 25, 0.32)'
  g.fillRect(x, y, length, 1.5)
  g.fillRect(x, y, 1.5, height)
}

// 페인트 벽: 아주 옅은 얼룩만 있는 바탕 (색은 재질 색으로 정한다)
export function wallTexture(widthM, heightM, anisotropy = 1) {
  const c = canvas()
  const g = c.getContext('2d')
  const random = seeded(11)
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, PX, PX)
  for (let i = 0; i < 2600; i++) {
    const shade = 236 + Math.floor(random() * 16)
    g.fillStyle = `rgba(${shade}, ${shade}, ${shade - 4}, 0.2)`
    const r = 2 + random() * 10
    // 가장자리 얼룩은 반대편에도 그려서 이어 붙여도 이음매가 보이지 않게 한다
    const [x, y] = [random() * PX, random() * PX]
    for (const dx of [-PX, 0, PX]) for (const dy of [-PX, 0, PX]) {
      g.beginPath()
      g.arc(x + dx, y + dy, r, 0, Math.PI * 2)
      g.fill()
    }
  }
  return toTexture(c, widthM / WALL_TILE_M, heightM / WALL_TILE_M, anisotropy)
}
