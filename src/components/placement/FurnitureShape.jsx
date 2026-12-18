import { useEffect, useMemo } from 'react'
import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Quaternion, Shape, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// furnitureShape()가 만든 부품 목록(mm)을 그린다. 부품 종류의 뜻은 utils/furnitureShape.js 맨 위에 적어 두었다.
const m = (mm) => mm / 1000
const up = new Vector3(0, 1, 0)
const soft = new Set(['main', 'soft', 'blanket', 'mesh', 'rattan', 'cord'])

export function FurnitureShape({ parts, colors }) {
  return parts.map((part, i) => <Part key={i} part={part} color={colors[part.tone]} />)
}

function Part({ part, color }) {
  const geometry = useMemo(() => toGeometry(part), [part])
  useEffect(() => () => geometry.dispose(), [geometry])
  const glass = part.tone === 'glass'
  const { position, quaternion } = useMemo(() => place(part), [part])
  return (
    <mesh geometry={geometry} position={position} quaternion={quaternion} castShadow={!glass} receiveShadow>
      <meshStandardMaterial color={color} roughness={glass ? 0.15 : soft.has(part.tone) ? 0.9 : 0.65}
        transparent={glass} opacity={glass ? 0.38 : 1} depthWrite={!glass} />
    </mesh>
  )
}

function place(p) {
  const quaternion = new Quaternion()
  if (p.shape !== 'rod') {
    if (p.tilt) quaternion.setFromAxisAngle(new Vector3(1, 0, 0), (p.tilt * Math.PI) / 180)
    return { position: p.at.map(m), quaternion }
  }
  const [from, to] = [new Vector3(...p.from.map(m)), new Vector3(...p.to.map(m))]
  quaternion.setFromUnitVectors(up, to.clone().sub(from).normalize())
  return { position: from.add(to).multiplyScalar(0.5), quaternion }
}

function toGeometry(p) {
  if (p.shape === 'rod') return new CylinderGeometry(m(p.r2), m(p.r), m(Math.hypot(...p.to.map((v, i) => v - p.from[i]))), 14)
  const [w, h, d] = p.size.map(m)
  const round = Math.min(m(p.round ?? 0), Math.min(w, h, d) / 2 - 0.0005)
  if (p.shape === 'box') return round > 0.002 ? new RoundedBoxGeometry(w, h, d, 3, round) : new BoxGeometry(w, h, d)
  if (p.shape === 'arch') return extrude(archOutline(w - 2 * round, h - 2 * round, m(p.rise)), d, round)
  // 나머지는 위에서 본 모양을 위로 밀어 올린다
  const outline = { disc: discOutline, pill: pillOutline, quarter: quarterOutline, wrap: wrapOutline }[p.shape]
  return extrude(outline(w - 2 * round, d - 2 * round, m(p.t ?? 0) - 2 * round, p.ring), h, round).rotateX(-Math.PI / 2)
}

// 모서리를 둥글린 만큼(bevel) 밖으로 커지므로 outline은 미리 그만큼 작게 그린다. 결과의 한가운데가 (0, 0, 0)이다
function extrude(shape, depth, bevel) {
  const flat = depth - 2 * bevel
  return new ExtrudeGeometry(shape, { depth: flat, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 28 }).translate(0, 0, -flat / 2)
}

const discOutline = (w, d) => new Shape().absellipse(0, 0, w / 2, d / 2, 0, Math.PI * 2)

function pillOutline(w, d) {
  const r = Math.min(w, d) / 2
  return new Shape().absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2).absarc(-w / 2 + r, 0, r, Math.PI / 2, (Math.PI * 3) / 2)
}

// 평면의 위쪽(+y)이 3D에서는 뒤쪽(-z)이 된다
const quarterOutline = (w, d) => new Shape().moveTo(-w / 2, d / 2).lineTo(-w / 2, -d / 2).absellipse(-w / 2, d / 2, w, d, -Math.PI / 2, 0).lineTo(-w / 2, d / 2)

function archOutline(w, h, rise) {
  const r = Math.min(rise, h)
  return new Shape().moveTo(-w / 2, -h / 2).lineTo(w / 2, -h / 2).lineTo(w / 2, h / 2 - r).absellipse(0, h / 2 - r, w / 2, r, 0, Math.PI).lineTo(-w / 2, -h / 2)
}

function wrapOutline(w, d, thickness, ring) {
  const t = Math.max(thickness, 0.004)
  if (ring) { // 쟁반 테두리처럼 한 바퀴 도는 벽
    const shape = discOutline(w, d)
    shape.holes.push(discOutline(w - 2 * t, d - 2 * t))
    return shape
  }
  const b = Math.min(d, w / 2) // 둥근 부분의 깊이. 나머지는 앞으로 곧게 뻗는다
  const y = d / 2 - b
  const tip = Math.min(-d / 2 + t / 2, y) // 앞쪽 끝은 반원으로 둥글게 막는다
  return new Shape().moveTo(w / 2, tip).lineTo(w / 2, y).absellipse(0, y, w / 2, b, 0, Math.PI).lineTo(-w / 2, tip)
    .absarc(-w / 2 + t / 2, tip, t / 2, Math.PI, Math.PI * 2).lineTo(-w / 2 + t, y).absellipse(0, y, w / 2 - t, b - t, Math.PI, 0, true)
    .lineTo(w / 2 - t, tip).absarc(w / 2 - t / 2, tip, t / 2, Math.PI, Math.PI * 2)
}
