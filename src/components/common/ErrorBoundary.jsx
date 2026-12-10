import { Component } from 'react'
import { Empty } from './Empty.jsx'

// 화면을 그리다 오류가 나면 흰 화면 대신 안내를 보여 준다. resetKey(주소)가 바뀌면 다시 그려 본다.
// React는 오류를 잡는 부품을 클래스로만 만들 수 있다.
export class ErrorBoundary extends Component {
  state = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  static getDerivedStateFromProps({ resetKey }, state) {
    return resetKey === state.resetKey ? null : { failed: false, resetKey }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="cart-page" role="alert">
        <Empty title="화면을 보여 드리지 못했어요" desc="잠시 문제가 생겼어요. 새로고침해도 계속되면 메인 화면에서 다시 시작해 주세요.">
          <div className="actions" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn" onClick={() => window.location.reload()}>새로고침</button>
            <a className="btn secondary" href="/">메인으로</a>
          </div>
        </Empty>
      </div>
    )
  }
}
