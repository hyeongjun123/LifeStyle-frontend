import { useEffect, useLayoutEffect, useMemo } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import { MathUtils } from 'three'
import { Furniture } from './PlacedFurniture.jsx'
import { floorTexture, wallTexture } from './roomTextures.js'

// 방과 가구를 3D로 그린다. three가 커서 배치 화면에서 필요할 때만 불러온다(RoomViewer의 lazy).
// 화면 밖의 값은 mm, 3D 안에서는 1 단위 = 1m로 쓴다.
// 지금 방은 입력한 크기의 마루 바닥과 페인트 벽(걸레받이 포함)이다. 깊이 지도(결과 API)가 나오면 Room만 실제 방 입체로 바꾼다.
const m = (mm) => mm / 1000
const FOV = 40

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
