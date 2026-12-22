import { Component, Suspense, useEffect, useMemo, useRef } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Box3, MathUtils, Matrix4, Plane, SRGBColorSpace, Vector3 } from 'three'
import { furnitureColors, furnitureShape } from '../../utils/furnitureShape.js'
import { reportModelProgress, waitForModel } from '../../utils/modelProgress.js'
import { coverTexture } from '../../utils/placementLayout.js'
import { FurnitureShape } from './FurnitureShape.jsx'

// 3D 방에 놓은 가구 하나. 크기로 만든 방(RoomScene)과 사진으로 만든 방(PhotoRoomScene)이 함께 쓴다.
// 가구의 부모 group이 방 좌표다: 바닥이 y = 0, x는 오른쪽, z는 앞쪽, 1 단위 = 1m. 사진 방은 부모 group을 기울여 실제 바닥에 맞춘다.
const m = (mm) => mm / 1000
const floorPlane = new Plane(new Vector3(0, 1, 0), 0)

// 바닥 위에서 끌어 옮긴다. 잡은 지점과 가구 중심의 차이를 기억해서, 잡는 순간 가구가 튀지 않게 한다.
// 누르면 그 가구를 고른다. 고른 가구는 바닥에 초록 테두리를 깐다
export function Furniture({ item, onMove, onSelect }) {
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
  // 누른 곳에서 나온 빛줄기를 방 좌표로 옮겨 바닥(y = 0)과 만나는 점을 찾는다. 사진 방에서는 방 좌표가 기울어 있다
  const onFloor = (e) => {
    const room = e.eventObject.parent
    const toRoom = new Matrix4().copy(room.matrixWorld).invert()
    return e.ray.clone().applyMatrix4(toRoom).intersectPlane(floorPlane, new Vector3())
  }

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
        ? <Fallback key={option.modelUrl} fallback={basic}><Suspense fallback={<>{basic}<Waiting url={option.modelUrl} /></>}><Model url={option.modelUrl} size={size} /></Suspense></Fallback>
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

// 모델을 받는 동안(기본 모양을 대신 보여 주는 동안) 화면 위 진행 안내에 이 주소를 올린다. 받기가 끝나거나 실패하거나 가구를 바꾸면 내린다
function Waiting({ url }) {
  useEffect(() => waitForModel(url), [url])
  return null
}

// 3D 모델(GLB)을 실제 규격에 맞춘다. 같은 주소는 한 번만 받아 다시 쓴다(useLoader 캐시). 받는 양은 진행 안내로 알린다: 크기를 재서 가로·높이·깊이를 맞추고, 바닥 한가운데를 (0, 0, 0)에 둔다
function Model({ url, size }) {
  const { scene } = useLoader(GLTFLoader, url, undefined, (e) => reportModelProgress(url, e)) // 압축하지 않은 GLB라 DRACO 등은 쓰지 않는다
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
