const rows = [['width', '가로'], ['depth', '깊이'], ['height', '높이']]
const mm = (n) => `${Number(n).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}mm`

const heads = {
  FIT: { title: '공간에 들어가요', desc: '가로·깊이·높이 모두 여유가 있어요.' },
  OVER: { title: '공간보다 커요', desc: '아래에서 넘는 항목을 확인해 주세요.' },
  UNKNOWN: { title: '비교할 수 없어요', desc: '이 옵션은 규격 정보가 없어 들어가는지 판단할 수 없어요.' },
}

// 규격 비교 결과 (F-FUR-04). 적합·초과는 글자로도 알려 주고, 넘는 항목은 "초과"를 함께 적는다
export function SizeCheckResult({ check, space }) {
  const head = heads[check.result] ?? heads.UNKNOWN
  const over = rows.filter(([key]) => check.margin[key] < 0).map(([, label]) => label)
  return (
    <section className={`pl-result is-${check.result.toLowerCase()}`} aria-labelledby="pl-result-title" role="status">
      <p className="pl-result-badge">{check.result === 'FIT' ? '적합' : check.result === 'OVER' ? '초과' : '판단 불가'}</p>
      <h3 id="pl-result-title">{head.title}</h3>
      <p className="muted">{check.result === 'OVER' ? `${over.join('·')} 크기가 공간보다 커요.` : head.desc}</p>
      {check.result !== 'UNKNOWN' && (
        <table className="pl-result-table">
          <thead><tr><th scope="col">항목</th><th scope="col">가구</th><th scope="col">공간</th><th scope="col">여유</th></tr></thead>
          <tbody>
            {rows.map(([key, label]) => {
              const margin = check.margin[key]
              return (
                <tr key={key} className={margin < 0 ? 'is-over' : undefined}>
                  <th scope="row">{label}</th>
                  <td>{mm(check.furniture[key])}</td>
                  <td>{mm(space[key])}</td>
                  <td>{margin < 0 ? `${mm(-margin)} 초과` : mm(margin)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      <p className="pl-result-note">단순 치수 비교예요. 장애물·통로·문 크기 등 실제로 설치할 수 있는지는 확인하지 않아요.</p>
    </section>
  )
}
