import { useEffect, useRef, useState } from 'react'
import { loadPostcode, toAddress } from '../../utils/postcode.js'

/**
 * '주소 찾기' 버튼과 카카오 우편번호 검색 창 (F-MYP-06, F-ORD-02).
 * 주소를 고르면 onSelect({ postalCode, address })를 부르고 detailId 입력칸으로 옮겨 간다
 */
export function AddressSearch({ onSelect, detailId }) {
  const [open, setOpen] = useState(false)
  const picked = useRef(false)
  const handleSelect = (found) => {
    picked.current = true
    onSelect(found)
    setOpen(false)
  }
  // 창이 떠 있는 동안에는 뒤쪽 입력칸에 커서를 둘 수 없어서, 창이 사라진 뒤에 옮긴다
  useEffect(() => {
    if (open || !picked.current) return
    picked.current = false
    document.getElementById(detailId)?.focus()
  }, [open, detailId])
  return (
    <>
      <button type="button" className="btn secondary address-find" onClick={() => setOpen(true)}>주소 찾기</button>
      {open && <SearchDialog onSelect={handleSelect} onClose={() => setOpen(false)} />}
    </>
  )
}

function SearchDialog({ onSelect, onClose }) {
  const dialog = useRef(null)
  const box = useRef(null)
  const select = useRef(onSelect)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    let closed = false
    dialog.current.showModal()
    loadPostcode().then((Postcode) => {
      if (closed) return
      setStatus('ready')
      new Postcode({ width: '100%', height: '100%', oncomplete: (data) => select.current(toAddress(data)) }).embed(box.current)
    }).catch(() => { if (!closed) setStatus('failed') })
    return () => { closed = true }
  }, [])

  return (
    <dialog ref={dialog} className="ai-dialog address-dialog" aria-labelledby="address-search-title" onClose={onClose}>
      <div className="ai-dialog-body">
        <div className="address-dialog-head">
          <h2 id="address-search-title">주소 찾기</h2>
          <button type="button" className="link" onClick={() => dialog.current.close()}>닫기</button>
        </div>
        {status === 'loading' && <p className="muted" role="status">주소 검색을 불러오는 중…</p>}
        {status === 'failed' && <p className="field-error" role="alert">주소 검색을 불러오지 못했어요. 창을 닫고 주소를 직접 입력해 주세요.</p>}
        <div ref={box} className="address-dialog-box" hidden={status !== 'ready'} />
      </div>
    </dialog>
  )
}
