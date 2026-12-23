import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import { BufferAttribute, BufferGeometry, CanvasTexture, MathUtils, Matrix4, MeshBasicMaterial, Quaternion, SRGBColorSpace, Vector3 } from 'three'
import { ROOM_PUSH, buildSurface, clampView, spaceFrame } from '../../utils/placementPhoto.js'
import { Furniture } from './PlacedFurniture.jsx'

// 사진으로 만든 방(배치 결과)에 가구를 놓아 그린다. 규칙은 팀 문서 '가구배치_3D_프론트_20261221.md' 4·5장.
// 방은 서버가 만든 방 메시 GLB(photo.room)로 그리고, 없으면 깊이 지도로 만든 대체 메시로 그린다. 둘 다 카메라 기준 3% 뒤로 민다.
// 사진 보기(원래 시점): 원본 사진을 그대로 깔고 그 위에 가구만 그린다. 방 메시는 깊이만 기록해서 사진 속 물체 뒤의 가구 부분을 가린다.
// 2.5D(시점을 돌렸을 때): 사진을 숨기고 방 메시에 사진을 입혀 그린다. AI가 채운 곳(꼭짓점 A = 0)은 꼭짓점 색을 쓴다.
// 빈 곳(방)을 끌면 바닥 가운데를 중심으로 조금 돌아본다. 시점이 0°, 0°로 돌아오면 다시 사진 보기다.
// photo: { result(parsePlacementResult 모양), imageUrl(브라우저에 있는 원본 사진), room(BufferGeometry 또는 null) }, view: { yaw, pitch } (도)
const PHOTO_MAX_WIDTH = 4096
const xAxis = new Vector3(1, 0, 0)
const OUTLINE = 'space-outline' // 전후 비교 캡처에서는 숨기는 공간 테두리
const SHOT_MAX_WIDTH = 2048 // 캡처 이미지 가로(원본 사진이 더 작으면 사진 크기)

// captureRef.current() → 지금 보이는 화면(사진 보기면 원본 사진 + 3D)을 JPEG Blob으로 (전후 비교용)
export default function PhotoRoomScene({ photo, area, items, view, onView, onMove, onSelect, label, captureRef }) {
  const { result, imageUrl } = photo
  const photoView = view.yaw === 0 && view.pitch === 0
  const imgRef = useRef(null)
  return (
    <div className="pl-photo-scene">
      <img ref={imgRef} src={imageUrl} alt="" aria-hidden="true" className="pl-photo-scene-img" hidden={!photoView} />
      <div className="pl-photo-scene-canvas">
        <Canvas flat frameloop="demand" dpr={[1, 2]} role="img" aria-label={label}
          camera={{ fov: result.camera.verticalFovDeg, near: 0.05, far: 200, position: [0, 0, 0] }}>
          <SceneBody photo={photo} area={area} photoView={photoView} items={items} view={view} onView={onView} onMove={onMove} onSelect={onSelect} />
          {captureRef && <Capture captureRef={captureRef} photoImg={photoView ? imgRef : null} imageWidth={result.image.width} />}
        </Canvas>
      </div>
    </div>
  )
}

// 화면 캡처. 그린 직후에 읽어야 하므로(그리기 버퍼를 남기지 않음) 잠깐 사진 크기로 키워 한 번 그리고 바로 2D 캔버스에 옮긴 뒤 되돌린다.
// 공간 테두리는 빼고 찍는다. 사진 보기에서는 3D 캔버스가 투명하니 원본 사진을 먼저 깔고 그 위에 3D를 얹는다
function Capture({ captureRef, photoImg, imageWidth }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    captureRef.current = () => {
      const source = gl.domElement
      const ratio = gl.getPixelRatio()
      const outline = scene.getObjectByName(OUTLINE)
      const out = document.createElement('canvas')
      try {
        gl.setPixelRatio(Math.min(imageWidth, SHOT_MAX_WIDTH) / source.clientWidth)
        if (outline) outline.visible = false
        gl.render(scene, camera)
        out.width = source.width
        out.height = source.height
        const ctx = out.getContext('2d')
        if (photoImg?.current) ctx.drawImage(photoImg.current, 0, 0, out.width, out.height)
        ctx.drawImage(source, 0, 0)
      } finally {
        if (outline) outline.visible = true
        gl.setPixelRatio(ratio)
        invalidate()
      }
      return new Promise((resolve, reject) => out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('화면을 저장하지 못했어요'))), 'image/jpeg', 0.92))
    }
    return () => { captureRef.current = null }
  }, [captureRef, photoImg, imageWidth, gl, scene, camera, invalidate])
  return null
}

function SceneBody({ photo, area, photoView, items, view, onView, onMove, onSelect }) {
  const { result } = photo
  return (
    <>
      {!photoView && <color attach="background" args={['#d9d2c4']} />}
      <hemisphereLight args={['#fff6e8', '#b58f63', 1.5]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[1.5, 4, 2]} intensity={1.4} />
      <CameraRig result={result} view={view} />
      <RoomSurface photo={photo} photoView={photoView} view={view} onView={onView} />
      <SpaceGroup result={result}>
        {/* 그림자 바닥은 가구를 옮길 수 있는 바닥 전체(area)를 덮는다. 공간 가운데가 원점이라 양쪽 중 먼 쪽 기준 */}
        <ContactShadows position-y={0.002} scale={[(2 * Math.max(-area.minX, area.maxX)) / 1000 + 0.5, (2 * Math.max(-area.minZ, area.maxZ)) / 1000 + 0.5]}
          resolution={512} far={1.2} blur={2.4} opacity={0.5} color="#3b2a1a" />
        <SpaceOutline space={result.space} />
        {items.map((item) => <Furniture key={item.key} item={item} onMove={(p) => onMove(item.key, p)} onSelect={() => onSelect(item.key)} />)}
      </SpaceGroup>
    </>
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
    <lineLoop name={OUTLINE} geometry={geometry} raycast={() => null}>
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

// 화면에 보이는 사진을 캔버스에 그려 텍스처로 쓴다(브라우저가 적용한 사진 회전이 그대로 남는다). 가로는 최대 4096px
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

// 사진 입힌 재질. 방 메시면 원본 사진에 보이던 곳(꼭짓점 A = 1)은 사진, AI가 채운 곳(A = 0)은 꼭짓점 색을 섞는다
function makePhotoMaterial(texture, withColors) {
  const material = new MeshBasicMaterial({ map: texture, vertexColors: withColors, toneMapped: false })
  if (withColors) {
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace('#include <map_fragment>', 'vec4 texel = texture2D( map, vMapUv ); diffuseColor = vec4( mix( vColor.rgb, texel.rgb, vColor.a ), 1.0 );')
    }
    material.customProgramCacheKey = () => 'room-photo-mix'
  }
  return material
}

// 방 면. 사진 보기에서는 깊이만 기록하고(색은 원본 사진), 2.5D에서는 사진을 입혀 그린다. 끌면 시점을 돌린다
function RoomSurface({ photo, photoView, view, onView }) {
  const { result, imageUrl, room } = photo
  const { depth, camera, image } = result
  const invalidate = useThree((s) => s.invalidate)
  const fallback = useMemo(() => (room ? null : toGeometry(buildSurface({
    values: depth.values, width: depth.width, height: depth.height, horizontalFovDeg: camera.horizontalFovDeg, aspect: image.height / image.width,
  }))), [room, depth, camera.horizontalFovDeg, image])
  useEffect(() => () => fallback?.dispose(), [fallback])
  const geometry = room ?? fallback
  const photoTexture = usePhotoTexture(imageUrl)
  const depthOnly = useMemo(() => new MeshBasicMaterial({ colorWrite: false }), [])
  const painted = useMemo(() => photoTexture && makePhotoMaterial(photoTexture, Boolean(room)), [photoTexture, room])
  useEffect(() => () => depthOnly.dispose(), [depthOnly])
  useEffect(() => () => painted?.dispose(), [painted])
  useEffect(() => { invalidate() }, [painted, photoView, invalidate])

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

  const material = photoView ? depthOnly : painted
  if (!material) return null
  return <mesh geometry={geometry} material={material} scale={ROOM_PUSH} renderOrder={-2} {...handlers} />
}
