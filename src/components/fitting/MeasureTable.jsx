export function MeasureTable({ measures }) {
  if (!measures?.length) return <span className="muted">실측 정보가 없어요</span>
  return (
    <table className="pd-table">
      <thead><tr><th scope="col">사이즈</th>{measures[0].items.map(([k]) => <th key={k} scope="col">{k}</th>)}</tr></thead>
      <tbody>{measures.map((m) => <tr key={m.size}><th scope="row">{m.size}</th>{m.items.map(([k, v]) => <td key={k}>{v}</td>)}</tr>)}</tbody>
    </table>
  )
}
