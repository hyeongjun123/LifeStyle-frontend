import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { BufferAttribute, BufferGeometry, CanvasTexture, MathUtils, Matrix4, Quaternion, SRGBColorSpace, TextureLoader, Vector3 } from 'three'
import { buildSurface, clampView, spaceFrame } from '../../utils/placementPhoto.js'
import { Furniture } from './PlacedFurniture.jsx'

// 사진으로 만든 방(배치 결과)에 가구를 놓아 그린다. 규칙은 팀 문서 '가구배치_3D_프론트.md' 4·5장.
// 원래 시점(카메라 원점, 회전 없음)에서는 사진과 방 면이 정확히 겹친다. 빈 곳(사진)을 끌면 바닥 가운데를 중심으로 조금 돌아본다.
// 방 면은 깊이를 기록해서, 사진 속 물체 뒤에 놓인 가구 부분은 가려진다.
// photo: { result(parsePlacementResult 모양), imageUrl(브라우저에 있는 원본 사진) }, view: { yaw, pitch } (도)
const PHOTO_MAX_WIDTH = 2048
const xAxis = new Vector3(1, 0, 0)

export default function PhotoRoomScene({ photo, items, view, onView, onMove, onSelect, label }) {
  const { result } = photo
  return (
    <Canvas flat frameloop="demand" dpr={[1, 2]} role="img" aria-label={label}
      camera={{ fov: result.camera.verticalFovDeg, near: 0.05, far: 200, position: [0, 0, 0] }}>
      <color attach="background" args={['#d9d2c4']} />
      <hemisphereLight args={['#fff6e8', '#b58f63', 1.5]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[1.5, 4, 2]} intensity={1.4} />
      <CameraRig result={result} view={view} />
      <Surfaces photo={photo} view={view} onView={onView} />
      <SpaceGroup result={result}>
        <ContactShadows position-y={0.002} scale={[result.space.width / 1000 + 1, result.space.depth / 1000 + 1]}
          resolution={512} far={1.2} blur={2.4} opacity={0.5} color="#3b2a1a" />
        <SpaceOutline space={result.space} />
        {items.map((item) => <Furniture key={item.key} item={item} onMove={(p) => onMove(item.key, p)} onSelect={() => onSelect(item.key)} />)}
      </SpaceGroup>
    </Canvas>
  )
}

// 시점 회전: 회전 중심 = 공간 바닥 가운데, (바닥 위쪽 축으로 좌우) × (x축으로 위아래)
function CameraRig({ result, view }) {
  const get = useThree((s) => s.get)
  useLayoutEffect(() => {
    const { camera, invalidate } = get()
    const pivot = new Vector3(...spaceFrame(result).center).multiplyScalar(1 / 1000)
    const up = new Vector3(...result.floor.up)
    const rot = new Quaternion().setFromAxisAngle(up, MathUtils.degToRad(view.yaw))
      .multiply(new Quaternion().setFromAxisAngle(xAxis, MathUtils.degToRad(view.pitch)))
    camera.position.copy(pivot).negate().applyQuaternion(rot).add(pivot)
    camera.quaternion.copy(rot)
    camera.updateMatrixWorld()
    invalidate()
  }, [result, view.yaw, view.pitch, get])
  return null
}

// 방 좌표(가구 배치 화면의 x·z, 바닥 y = 0)를 사진 속 실제 바닥에 맞춘다
function SpaceGroup({ result, children }) {
  const ref = useRef(null)
  const matrix = useMemo(() => new Matrix4().fromArray(spaceFrame(result).matrix), [result])
  useLayoutEffect(() => {
    ref.current.matrix.copy(matrix)
    ref.current.matrixWorldNeedsUpdate = true
  }, [matrix])
  return <group ref={ref} matrixAutoUpdate={false}>{children}</group>
}

// 입력한 배치 공간을 바닥에 얇은 초록 테두리로 보여 준다
function SpaceOutline({ space }) {
  const geometry = useMemo(() => {
    const [w, d] = [space.width / 2000, space.depth / 2000]
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array([-w, 0.004, -d, w, 0.004, -d, w, 0.004, d, -w, 0.004, d]), 3))
    return g
  }, [space.width, space.depth])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <lineLoop geometry={geometry} raycast={() => null}>
      <lineBasicMaterial color="#2f6b45" transparent opacity={0.8} depthTest={false} />
    </lineLoop>
  )
}

function toGeometry({ positions, uvs, indices }) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(positions, 3))
  g.setAttribute('uv', new BufferAttribute(uvs, 2))
  g.setIndex(new BufferAttribute(indices, 1))
  return g
}

// 화면에 보이는 사진을 캔버스에 그려 텍스처로 쓴다(브라우저가 적용한 사진 회전이 그대로 남는다). 가로는 최대 2048px
function usePhotoTexture(url) {
  const [texture, setTexture] = useState(null)
  useEffect(() => {
    let made = null
    const img = new Image()
    img.onload = () => {
      const ratio = Math.min(1, PHOTO_MAX_WIDTH / img.naturalWidth)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.naturalWidth * ratio)
      canvas.height = Math.round(img.naturalHeight * ratio)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      made = new CanvasTexture(canvas)
      made.colorSpace = SRGBColorSpace
      setTexture(made)
    }
    img.src = url
    return () => { img.onload = null; made?.dispose() }
  }, [url])
  return texture
}

// 복원 이미지(data URL). 없으면 null
function useRestoreTexture(url) {
  const [texture, setTexture] = useState(null)
  useEffect(() => {
    if (!url) return undefined
    let made = null
    new TextureLoader().load(url, (t) => { made = t; t.colorSpace = SRGBColorSpace; setTexture(t) })
    return () => made?.dispose()
  }, [url])
  return url ? texture : null
}

// 사진 면과, 있으면 복원 면. 둘 다 깊이를 기록해 그 뒤의 가구를 가린다. 사진 면을 끌면 시점을 돌린다
function Surfaces({ photo, view, onView }) {
  const { result, imageUrl } = photo
  const { depth, camera, image, cuts, restoration } = result
  const aspect = image.height / image.width
  const invalidate = useThree((s) => s.invalidate)
  const photoGeometry = useMemo(() => toGeometry(buildSurface({
    values: depth.values, width: depth.width, height: depth.height, horizontalFovDeg: camera.horizontalFovDeg, aspect, cuts,
  })), [depth, camera.horizontalFovDeg, aspect, cuts])
  const restoreGeometry = useMemo(() => restoration && toGeometry(buildSurface({
    values: restoration.depth, width: restoration.width, height: restoration.height, horizontalFovDeg: camera.horizontalFovDeg, aspect, mode: 'restore',
  })), [restoration, camera.horizontalFovDeg, aspect])
  useEffect(() => () => { photoGeometry.dispose(); restoreGeometry?.dispose() }, [photoGeometry, restoreGeometry])
  const photoTexture = usePhotoTexture(imageUrl)
  const restoreTexture = useRestoreTexture(restoration?.imageUrl)
  useEffect(() => { invalidate() }, [photoTexture, restoreTexture, invalidate])

  const grab = useRef(null)
  const { maxYawDeg, maxPitchDeg } = result.view
  const start = (e) => {
    e.stopPropagation()
    e.target.setPointerCapture(e.pointerId)
    grab.current = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch }
  }
  const drag = (e) => {
    if (!grab.current) return
    const { x, y, yaw, pitch } = grab.current
    onView({ yaw: clampView(yaw - (e.clientX - x) * 0.12, maxYawDeg), pitch: clampView(pitch - (e.clientY - y) * 0.08, maxPitchDeg) })
  }
  const end = () => { grab.current = null }
  const handlers = { onPointerDown: start, onPointerMove: drag, onPointerUp: end, onPointerCancel: end, onLostPointerCapture: end }

  if (!photoTexture) return null
  return (
    <>
      <mesh geometry={photoGeometry} {...handlers}>
        <meshBasicMaterial map={photoTexture} toneMapped={false} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
      </mesh>
      {restoreGeometry && restoreTexture && (
        <mesh geometry={restoreGeometry} renderOrder={1} {...handlers}>
          <meshBasicMaterial map={restoreTexture} toneMapped={false} polygonOffset polygonOffsetFactor={2} polygonOffsetUnits={2} />
        </mesh>
      )}
    </>
  )
}
