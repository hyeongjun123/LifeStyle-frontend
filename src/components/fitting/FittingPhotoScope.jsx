import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { setPhoto } from '../../data/sampleFitting.js'

/**
 * 가상 피팅 화면들을 감싼다. 옷을 바꾸거나 다시 고르는 동안에는 전신 사진을 유지하고,
 * 피팅을 벗어나면(다른 화면 이동, 로그아웃, 세션 만료) 사진과 미리보기 주소를 지운다.
 */
export function FittingPhotoScope() {
  useEffect(() => () => { setPhoto(null) }, [])
  return <Outlet />
}
