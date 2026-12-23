import { useRef, useState } from 'react'
import { deleteAddress, fetchAddresses, saveAddress, setDefaultAddress } from '../../api/addressApi.js'
import { useCart } from '../../cart/cartStore.js'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { AddressForm } from '../../components/my/AddressForm.jsx'
import {
  deleteSampleAddress, formatAddress, sampleAddressList, saveSampleAddress, setDefaultSampleAddress,
} from '../../data/sampleMyPage.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { addressFailure, MAX_ADDRESSES } from '../../utils/addressRules.js'

// U-05 배송지 관리 (F-MYP-06). 여러 곳 등록·수정·삭제, 기본 배송지는 한 곳.
// 주소록을 바꿔도 이미 주문한 건의 배송지는 그대로다.
const blank = { label: '', recipient: '', phone: '', postalCode: '', address: '', detailAddress: '', isDefault: false }
const server = { save: saveAddress, remove: deleteAddress, makeDefault: setDefaultAddress }
const sample = { save: saveSampleAddress, remove: deleteSampleAddress, makeDefault: setDefaultSampleAddress }

export default function AddressesPage() {
  const work = useCart().source === 'sample' ? sample : server
  const [version, setVersion] = useState(0) // 바꾼 뒤 올리면 목록을 다시 불러온다
  const request = useMemberRequest({ version }, fetchAddresses, sampleAddressList)
  const [editing, setEditing] = useState(null) // null | 'new' | addressId
  const [notice, setNotice] = useState(null) // { text, error }
  const [busy, setBusy] = useState(false)
  const sending = useRef(false) // 화면이 다시 그려지기 전에 또 눌러도 한 번만 보낸다

  const list = request.data
  const open = (target) => { setEditing(target); setNotice(null) }

  // 한 번에 하나씩 보내고 목록을 새로 불러온다. 실패하면 입력칸별 문구를 돌려준다
  const run = async (send, message) => {
    if (sending.current) return null
    sending.current = true
    setBusy(true)
    setNotice(null)
    try {
      await send()
      setNotice({ text: message })
    } catch (error) {
      if (error.code !== 'ADDRESS_NOT_FOUND') return addressFailure(error)
      setEditing(null) // 다른 창에서 먼저 지운 배송지
      setNotice({ text: '이미 삭제된 배송지예요. 목록을 새로 불러왔어요.', error: true })
    } finally {
      sending.current = false
      setBusy(false)
    }
    setVersion((n) => n + 1)
    return null
  }
  const runInList = async (send, message) => {
    const failed = await run(send, message)
    if (failed) setNotice({ text: Object.values(failed).join(' '), error: true })
  }

  const handleSave = (address, wasDefault) => run(async () => {
    await work.save(address, wasDefault)
    setEditing(null)
  }, address.addressId ? '배송지를 수정했어요.' : '배송지를 추가했어요.')
  const handleRemove = (a) => {
    const next = a.isDefault && list.length > 1 ? ' 가장 최근에 추가한 배송지가 기본 배송지가 돼요.' : ''
    if (!window.confirm(`‘${a.label}’ 배송지를 삭제할까요?${next}`)) return
    runInList(() => work.remove(a.addressId), '배송지를 삭제했어요.')
  }
  const handleDefault = (a) => runInList(() => work.makeDefault(a.addressId), `‘${a.label}’ 배송지를 기본으로 지정했어요.`)

  const full = list?.length >= MAX_ADDRESSES
  return (
    <div className="my-sub">
      <MyHead eyebrow="Address Book" title="배송지 관리" desc="주문서에서 고를 배송지를 저장해 두세요. 주소를 바꿔도 이미 주문한 건에는 영향이 없어요.">
        {list && editing === null && <button type="button" className="btn secondary" disabled={full} onClick={() => open('new')}>새 배송지 추가</button>}
      </MyHead>

      <p className="sr" role="status">{notice?.text}</p>
      {notice && <p className={`notice${notice.error ? ' notice-error' : ''}`} aria-hidden="true">{notice.text}</p>}
      {full && <p className="muted">배송지는 최대 {MAX_ADDRESSES}곳까지 저장할 수 있어요. 새로 추가하려면 쓰지 않는 배송지를 삭제해 주세요.</p>}

      {editing === 'new' && (
        <AddressForm initial={blank} isFirst={list?.length === 0} busy={busy} onSave={handleSave} onCancel={() => setEditing(null)} />
      )}

      {!list ? <LoadState request={request} loading="배송지를 불러오는 중이에요…" title="배송지를 불러오지 못했어요" /> : list.length > 0 ? (
        <ul className="address-list" aria-busy={busy || request.loading}>
          {list.map((a) => editing === a.addressId ? (
            <li key={a.addressId}>
              <AddressForm initial={a} busy={busy} onSave={handleSave} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={a.addressId} className="my-card address-card">
              <div>
                <p className="address-name">{a.isDefault && <span className="tag-default">기본</span>} {a.label}</p>
                <p>{a.recipient} · {a.phone}</p>
                <p className="muted">{formatAddress(a)}</p>
              </div>
              <div className="address-actions">
                {!a.isDefault && <button type="button" className="link" disabled={busy} onClick={() => handleDefault(a)}>기본으로 지정</button>}
                <button type="button" className="btn secondary" disabled={busy} onClick={() => open(a.addressId)}>수정</button>
                <button type="button" className="btn secondary" disabled={busy} onClick={() => handleRemove(a)}>삭제</button>
              </div>
            </li>
          ))}
        </ul>
      ) : editing !== 'new' && (
        <Empty title="저장된 배송지가 없어요" desc="자주 쓰는 주소를 저장해 두면 주문할 때 바로 고를 수 있어요." />
      )}
    </div>
  )
}
