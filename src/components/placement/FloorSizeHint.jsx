import { useMemo } from 'react'
import { floorProblem, suggestSize } from '../../utils/floorCheck.js'

const mm = (n) => n.toLocaleString('ko-KR')
const reasons = {
  order: '점 순서가 맞지 않아요. 뒤 왼쪽 → 뒤 오른쪽 → 앞 오른쪽 → 앞 왼쪽 순서로 다시 찍어 주세요.',
  size: '가로와 깊이의 비율이 사진 속 네 점과 맞지 않아요.',
  height: '크기가 사진 속 네 점과 맞지 않아요. 방 전체가 아니라 네 점 안쪽 바닥의 크기를 넣어 주세요.',
  shape: '네 점이 바닥 위 직사각형으로 보이지 않아요. 타일이나 러그처럼 모서리가 뚜렷한 곳에 맞춰 점을 옮겨 주세요.',
}

/**
 * 바닥 네 점을 다 찍었을 때, 입력한 가로·깊이로 사진 방을 만들 수 있는지 보내기 전에 알려 준다.
 * 맞지 않거나 아직 비어 있으면 사진에서 어림한 크기를 넣을 수 있게 한다. onApply({ width, depth })
 */
export function FloorSizeHint({ points, aspect, width, depth, onApply }) {
  const filled = width > 0 && depth > 0
  const { problem, size } = useMemo(() => {
    const found = filled ? floorProblem(points, { width, depth }, aspect) : null
    const needsSize = !filled || (found && found !== 'order')
    return { problem: found, size: needsSize ? suggestSize(points, aspect, found === 'size' ? width : null) : null }
  }, [points, aspect, filled, width, depth])

  if (filled && !problem) return <p className="pl-size-hint is-ok" role="status">사진 속 네 점과 크기가 잘 맞아요.</p>
  if (!problem && !size) return null
  return (
    <div className={`pl-size-hint${problem ? ' is-bad' : ''}`} role="status">
      <p>{problem ? reasons[problem] : '크기를 모르면 사진으로 어림한 값을 넣을 수 있어요.'}</p>
      {size && (
        <p>
          <button type="button" className="link" onClick={() => onApply(size)}>가로 {mm(size.width)} × 깊이 {mm(size.depth)}mm 넣기</button>
          <span className="muted"> 사진으로 어림한 값이라, 직접 잰 크기가 있으면 그게 더 정확해요.</span>
        </p>
      )}
    </div>
  )
}
