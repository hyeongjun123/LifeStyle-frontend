import { Route, Routes } from 'react-router-dom'
import { RequireAdmin, RequireMember } from './auth/guards.jsx'
import Layout from './components/Layout.jsx'
import MyLayout from './components/MyLayout.jsx'
import CartPage from './pages/CartPage.jsx'
import CheckoutPage from './pages/CheckoutPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MyPage from './pages/MyPage.jsx'
import AddressesPage from './pages/my/AddressesPage.jsx'
import OrderCancelPage from './pages/my/OrderCancelPage.jsx'
import OrderDetailPage from './pages/my/OrderDetailPage.jsx'
import OrdersPage from './pages/my/OrdersPage.jsx'
import ProfileEditPage from './pages/my/ProfileEditPage.jsx'
import ReviewPage from './pages/my/ReviewPage.jsx'
import WishlistPage from './pages/my/WishlistPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import OrderCompletePage from './pages/OrderCompletePage.jsx'
import Placeholder from './pages/Placeholder.jsx'

// 화면 ID는 「화면 순서도」, 기능 ID는 「기능명세서」 기준.
// Placeholder는 하나씩 실제 화면으로 바꿔 나간다.
const P = (screen, title, ...features) => <Placeholder screen={screen} title={title} features={features} />

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* 누구나 */}
        <Route index element={<HomePage />} />
        <Route path="list/:category" element={P('C-01 / F-01 · S-02', '상품 목록·검색', 'F-PRD-03', 'F-PRD-04', 'F-PRD-05', 'F-PRD-06', 'F-WIS-01', 'F-WIS-03')} />
        <Route path="products/:productId" element={P('C-02 / F-02', '상품 상세', 'F-PRD-07', 'F-PRD-08', 'F-REV-01', 'F-WIS-01', 'F-WIS-03', 'F-CRT-01')} />
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={P('A-02', '추가 정보 입력', 'F-MEM-02')} />

        {/* 회원 전용 */}
        <Route element={<RequireMember />}>
          <Route path="ai" element={P('S-03', 'AI 상품 검색', 'F-AIS-01', 'F-AIS-10', 'F-AIS-11', 'F-AIS-12', 'F-AIS-13')} />
          <Route path="fitting" element={P('C-03', '가상 피팅 상품 선택', 'F-FIT-02')} />
          <Route path="fitting/:productId" element={P('C-03 / C-04', '가상 피팅', 'F-FIT-01', 'F-FIT-04', 'F-FIT-06', 'F-FIT-07', 'F-FIT-08', 'F-FIT-09')} />
          <Route path="placement" element={P('F-03', '가구 배치 상품 선택 · 추가 기능', 'F-FUR-03')} />
          <Route path="placement/:productId" element={P('F-03 / F-04', '가상 가구 배치 · 추가 기능', 'F-FUR-01', 'F-FUR-02', 'F-FUR-04', 'F-FUR-05', 'F-FUR-07', 'F-FUR-08', 'F-FUR-09', 'F-FUR-10')} />
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders/:orderId/complete" element={<OrderCompletePage />} />

          {/* 마이페이지 영역: 왼쪽 탭 메뉴(MyLayout) 안에서 열린다 */}
          <Route element={<MyLayout />}>
            <Route path="my" element={<MyPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="orders/:orderId" element={<OrderDetailPage />} />
            <Route path="orders/:orderId/cancel" element={<OrderCancelPage />} />
            <Route path="orders/:orderId/items/:orderItemId/review" element={<ReviewPage />} />
            <Route path="wishlist" element={<WishlistPage />} />
            <Route path="my/edit" element={<ProfileEditPage />} />
            <Route path="my/addresses" element={<AddressesPage />} />
          </Route>
        </Route>

        {/* 관리자 전용 */}
        <Route path="admin" element={<RequireAdmin />}>
          <Route path="products" element={P('M-01', '상품 관리', 'F-ADM-02', 'F-ADM-03', 'F-ADM-04', 'F-ADM-05', 'F-ADM-06', 'F-ADM-07')} />
          <Route path="members" element={P('M-02', '회원 관리', 'F-ADM-08', 'F-ADM-09')} />
          <Route path="orders" element={P('M-03', '주문 관리', 'F-ADM-10', 'F-ADM-11', 'F-ADM-12', 'F-ORD-06', 'F-ORD-07')} />
          <Route path="dashboard" element={P('M-04', '통계 대시보드 · 추가 기능', 'F-ADM-13')} />
          <Route path="ai-data" element={P('M-05', 'AI 데이터 관리', 'F-DAT-05', 'F-DAT-07', 'F-DAT-08')} />
          <Route path="tags" element={P('M-06', '태그 관리', 'F-ADM-14', 'F-ADM-15')} />
          <Route path="ai-policy" element={P('M-07', 'AI 운영 설정', 'F-ADM-16')} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
