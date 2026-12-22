import { BufferAttribute } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { projectToPhoto } from './placementPhoto.js'

// 방 메시 GLB(GET /api/placements/{requestKey}/room)를 읽는다. 규칙은 팀 문서 '가구배치_3D_프론트_20261221.md' 4장 A.
// 단위 m, 원래 카메라가 원점에서 -z를 본다(결과 JSON과 같은 좌표). 꼭짓점 색 COLOR_0의 A = 1이면 원본 사진에 보이던 곳, 0이면 AI가 채운 곳.
// 재질·텍스처는 없으므로 꼭짓점을 원래 카메라로 사진에 다시 비춘 위치를 사진 좌표(uv)로 붙여 둔다.
// 3D 라이브러리가 커서 이 파일은 필요할 때만 불러온다(import()).

/** GLB → 사진 좌표를 붙인 BufferGeometry (position·color(RGBA)·uv·index). 형식이 맞지 않으면 오류 */
export async function readRoomGlb(buffer, { horizontalFovDeg, aspect }) {
  const gltf = await new GLTFLoader().parseAsync(buffer, '')
  gltf.scene.updateMatrixWorld(true)
  let mesh = null
  gltf.scene.traverse((o) => { if (!mesh && o.isMesh) mesh = o })
  const geometry = mesh?.geometry
  const color = geometry?.getAttribute('color')
  if (!geometry?.getAttribute('position') || !color || color.itemSize !== 4) {
    gltf.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.() })
    throw new Error('방 메시 형식이 맞지 않아요')
  }
  geometry.applyMatrix4(mesh.matrixWorld) // 노드에 위치·회전이 있어도 카메라 좌표로 맞춘다
  geometry.setAttribute('uv', new BufferAttribute(projectToPhoto(geometry.getAttribute('position').array, { horizontalFovDeg, aspect }), 2))
  gltf.scene.traverse((o) => { o.material?.dispose?.() }) // 재질은 화면에서 새로 만든다
  return geometry
}
