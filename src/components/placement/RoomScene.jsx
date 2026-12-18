import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls, useGLTF, useTexture } from '@react-three/drei'
import { Box3, MathUtils, Plane, SRGBColorSpace, Vector3 } from 'three'
import { furnitureColors, furnitureShape } from '../../utils/furnitureShape.js'
import { coverTexture } from '../../utils/placementLayout.js'
import { FurnitureShape } from './FurnitureShape.jsx'
import { floorTexture, wallTexture } from './roomTextures.js'

// 방과 가구를 3D로 그린다. three가 커서 배치 화면에서 필요할 때만 불러온다(RoomViewer의 lazy).
// 화면 밖의 값은 mm, 3D 안에서는 1 단위 = 1m로 쓴다.
// 지금 방은 입력한 크기의 마루 바닥과 페인트 벽(걸레받이 포함)이다. 깊이 지도(결과 API)가 나오면 Room만 실제 방 입체로 바꾼다.
const m = (mm) => mm / 1000
const FOV = 40
const floorPlane = new Plane(new Vector3(0, 1, 0), 0)

// items: [{ key, product, option, position, rotation, over, selected }]. 가구를 누르면 onSelect(key), 끌면 onMove(key, { x, z })
export default function RoomScene({ room, items, viewKey, onMove, onSelect, label }) {
  return (
    <Canvas flat shadows="percentage" frameloop="demand" dpr={[1, 2]} camera={{ fov: FOV }} role="img" aria-label={label}>
      <color attach="background" args={['#e9e3d6']} />
      {/* 위는 따뜻한 천장빛, 아래는 마루에서 튀는 빛으로 채우고, 해가 그림자를 만든다 */}
      <hemisphereLight args={['#fff6e8', '#b58f63', 1.6]} />
      <ambientLight intensity={0.7} />
      <Sun room={room} />
      <Room room={room} />
      {/* 가구가 바닥에 닿는 곳의 옅은 그림자. 해 그림자만으로는 가구가 떠 보인다 */}
      <ContactShadows position-y={0.002} scale={[m(room.width), m(room.depth)]} resolution={512} far={1.2} blur={2.4} opacity={0.55} color="#3b2a1a" />
      {items.map((item) => <Furniture key={item.key} item={item} onMove={(p) => onMove(item.key, p)} onSelect={() => onSelect(item.key)} />)}
      <OrbitControls makeDefault enablePan={false} enableZoom={false} enableDamping={false}
        minAzimuthAngle={-Math.PI / 6} maxAzimuthAngle={Math.PI / 6} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 2.1} />
      <StartView room={room} viewKey={viewKey} />
    </Canvas>
  )
}

// 방 전체가 보이는 정면 시점. 방 크기나 화면 비율이 바뀌거나 "처음 시점으로"(viewKey)를 누르면 다시 맞춘다
function StartView({ room, viewKey }) {
  const get = useThree((s) => s.get)
  const ready = useThree((s) => Boolean(s.controls)) // OrbitControls가 준비되면 한 번 더 맞춘다
  const aspect = useThree((s) => s.size.width / s.size.height)
  useLayoutEffect(() => {
    const { camera, controls, invalidate } = get()
    const [w, d, h] = [m(room.width), m(room.depth), m(room.height)]
    const half = Math.tan(MathUtils.degToRad(FOV / 2))
    const distance = d / 2 + Math.max(h / 2 / half, w / 2 / (half * aspect)) * 1.2
    const tilt = MathUtils.degToRad(18)
    camera.position.set(0, h * 0.4 + Math.sin(tilt) * distance, Math.cos(tilt) * distance)
    camera.near = distance / 100
    camera.far = distance * 10
    camera.updateProjectionMatrix()
    controls?.target.set(0, h * 0.4, 0)
    controls?.update()
    invalidate()
  }, [room, viewKey, aspect, ready, get])
  return null
}

function Sun({ room }) {
  const size = Math.max(m(room.width), m(room.depth), m(room.height))
  return (
    <directionalLight key={size} position={[size * 0.5, size * 1.6, size * 0.9]} intensity={1.6} castShadow
      shadow-mapSize={[2048, 2048]} shadow-radius={6} shadow-normalBias={size * 0.004}
      shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size}
      shadow-camera-near={size * 0.1} shadow-camera-far={size * 5} />
  )
}

const BASEBOARD = { height: 0.08, depth: 0.01 } // 걸레받이 8cm, 두께 1cm

// 벽은 안쪽 면만 그려서, 시점을 돌려도 앞을 가리는 벽은 보이지 않는다
function Room({ room }) {
  const [w, d, h] = [m(room.width), m(room.depth), m(room.height)]
  const anisotropy = useThree((s) => s.gl.capabilities.getMaxAnisotropy())
  const floor = useMemo(() => floorTexture(w, d, anisotropy), [w, d, anisotropy])
  const backWall = useMemo(() => wallTexture(w, h, anisotropy), [w, h, anisotropy])
  const sideWall = useMemo(() => wallTexture(d, h, anisotropy), [d, h, anisotropy])
  useEffect(() => () => { floor.dispose(); backWall.dispose(); sideWall.dispose() }, [floor, backWall, sideWall])
  const walls = [
    { key: 'back', position: [0, h / 2, -d / 2], rotation: 0, width: w, map: backWall, color: '#f6f1e7' },
    { key: 'left', position: [-w / 2, h / 2, 0], rotation: Math.PI / 2, width: d, map: sideWall, color: '#efe8db' },
    { key: 'right', position: [w / 2, h / 2, 0], rotation: -Math.PI / 2, width: d, map: sideWall, color: '#efe8db' },
  ]
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={floor} roughness={0.72} />
      </mesh>
      {walls.map((wall) => (
        <group key={wall.key} position={wall.position} rotation-y={wall.rotation}>
          <mesh receiveShadow>
            <planeGeometry args={[wall.width, h]} />
            <meshStandardMaterial map={wall.map} color={wall.color} roughness={0.95} />
          </mesh>
          <mesh position={[0, BASEBOARD.height / 2 - h / 2, BASEBOARD.depth / 2]} receiveShadow raycast={() => null}>
            <boxGeometry args={[wall.width, BASEBOARD.height, BASEBOARD.depth]} />
            <meshStandardMaterial color="#fbf8f2" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// 바닥 위에서 끌어 옮긴다. 잡은 지점과 가구 중심의 차이를 기억해서, 잡는 순간 가구가 튀지 않게 한다.
// 누르면 그 가구를 고른다. 고른 가구는 바닥에 초록 테두리를 깐다
function Furniture({ item, onMove, onSelect }) {
  const { product, option, position, rotation, over, selected } = item
  const { type, name } = product
  const [width, depth, height] = [option.widthMm, option.depthMm, option.heightMm]
  // 모양은 끌 때마다 다시 만들지 않게 규격이 바뀔 때만 만든다 (부품 모양이 바뀌면 3D 도형을 새로 만든다)
  const shape = useMemo(() => furnitureShape({ type, name, width, depth, height }), [type, name, width, depth, height])
  const colors = useMemo(() => furnitureColors({ type, name, label: option.label }), [type, name, option.label])
  const imageUrl = option.imageUrl ?? product.imageUrl
  const grab = useRef(null)
  const get = useThree((s) => s.get)
  const setCursor = (cursor) => { get().gl.domElement.style.cursor = cursor }
  const allowTurning = (on) => { const { controls } = get(); if (controls) controls.enabled = on }
  const size = [m(option.widthMm), m(option.heightMm), m(option.depthMm)]
  const onFloor = (e) => e.ray.intersectPlane(floorPlane, new Vector3())

  const start = (e) => {
    const point = onFloor(e)
    if (!point) return
    e.stopPropagation()
    onSelect()
    e.target.setPointerCapture(e.pointerId)
    grab.current = { x: position.x - point.x * 1000, z: position.z - point.z * 1000 }
    allowTurning(false) // 가구를 끄는 동안 시점은 돌리지 않는다
    setCursor('grabbing')
  }
  const drag = (e) => {
    if (!grab.current) return
    const point = onFloor(e)
    if (point) onMove({ x: point.x * 1000 + grab.current.x, z: point.z * 1000 + grab.current.z })
  }
  const end = () => {
    if (!grab.current) return
    grab.current = null
    allowTurning(true)
    setCursor('grab')
  }

  // 3D 모델 → 종류별 기본 모양 → 사진 상자 순서로 쓴다
  const basic = shape ? <FurnitureShape parts={shape} colors={colors} /> : <PhotoBox size={size} imageUrl={imageUrl} />
  return (
    <group position={[m(position.x), 0, m(position.z)]} rotation-y={-MathUtils.degToRad(rotation)}
      onPointerDown={start} onPointerMove={drag} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onPointerOver={() => { if (!grab.current) setCursor('grab') }}
      onPointerOut={() => { if (!grab.current) setCursor('') }}>
      {option.modelUrl
        ? <Fallback key={option.modelUrl} fallback={basic}><Suspense fallback={basic}><Model url={option.modelUrl} size={size} /></Suspense></Fallback>
        : basic}
      {selected && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.004} raycast={() => null}>
          <planeGeometry args={[size[0] + 0.08, size[2] + 0.08]} />
          <meshBasicMaterial color="#2f6b45" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      )}
      {over && (
        <mesh position-y={size[1] / 2} raycast={() => null}>
          <boxGeometry args={size.map((n) => n * 1.01)} />
          <meshBasicMaterial color="#a33a2a" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

// 3D 모델(GLB)을 실제 규격에 맞춘다: 크기를 재서 가로·높이·깊이를 맞추고, 바닥 한가운데를 (0, 0, 0)에 둔다
function Model({ url, size }) {
  const { scene } = useGLTF(url, false, false) // 압축 해제 파일을 외부 서버에서 받지 않는다
  const [w, h, d] = size
  const fitted = useMemo(() => {
    const object = scene.clone(true)
    object.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
    const box = new Box3().setFromObject(object)
    const real = box.getSize(new Vector3())
    const center = box.getCenter(new Vector3())
    if (!(real.x > 0 && real.y > 0 && real.z > 0)) throw new Error('크기를 잴 수 없는 3D 모델')
    return { object, offset: [-center.x, -box.min.y, -center.z], scale: [w / real.x, h / real.y, d / real.z] }
  }, [scene, w, h, d])
  return <group scale={fitted.scale}><primitive object={fitted.object} position={fitted.offset} /></group>
}

// 3D 모델도 없고 모양을 모르는 종류의 가구: 실제 규격의 상자 앞면에 사진을 붙인다
function PhotoBox({ size, imageUrl }) {
  const [w, h, d] = size
  return (
    <group>
      <mesh position-y={h / 2} castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color="#a88962" roughness={0.8} />
      </mesh>
      {imageUrl && (
        <Fallback key={imageUrl} fallback={null}>
          <Suspense fallback={null}><FrontPhoto url={imageUrl} width={w} height={h} z={d / 2 + 0.002} /></Suspense>
        </Fallback>
      )}
    </group>
  )
}

function FrontPhoto({ url, width, height, z }) {
  const loaded = useTexture(url)
  const texture = useMemo(() => {
    const t = loaded.clone() // 같은 사진을 다른 규격에도 쓰므로 원본 텍스처는 그대로 둔다
    const { repeat, offset } = coverTexture(loaded.image.width / loaded.image.height, width / height)
    t.colorSpace = SRGBColorSpace
    t.repeat.set(...repeat)
    t.offset.set(...offset)
    return t
  }, [loaded, width, height])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <mesh position={[0, height / 2, z]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

// 사진이나 모델을 불러오지 못하면 그 부분만 대신 그린다
class Fallback extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}
