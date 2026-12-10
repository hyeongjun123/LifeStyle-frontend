import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAdmin, RequireMember } from './auth/guards.jsx'
import AdminLayout from './components/AdminLayout.jsx'
import { FittingPhotoScope } from './components/fitting/FittingPhotoScope.jsx'
import Layout from './components/Layout.jsx'
import AdminAiDataPage from './pages/admin/AdminAiDataPage.jsx'
import AdminAiPolicyPage from './pages/admin/AdminAiPolicyPage.jsx'
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx'
import AdminMemberDetailPage from './pages/admin/AdminMemberDetailPage.jsx'
import AdminMembersPage from './pages/admin/AdminMembersPage.jsx'
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage.jsx'
import AdminOrdersPage from './pages/admin/AdminOrdersPage.jsx'
import AdminProductFormPage from './pages/admin/AdminProductFormPage.jsx'
import AdminProductsPage from './pages/admin/AdminProductsPage.jsx'
import AdminTagsPage from './pages/admin/AdminTagsPage.jsx'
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
import ProductDetailPage from './pages/ProductDetailPage.jsx'
import AiSearchPage from './pages/AiSearchPage.jsx'
import FittingPage from './pages/FittingPage.jsx'
import FittingSelectPage from './pages/FittingSelectPage.jsx'
import ProductListPage from './pages/ProductListPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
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
        <Route path="list/:category" element={<ProductListPage />} />
        <Route path="products/:productId" element={<ProductDetailPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignupPage />} />

        {/* 회원 전용 */}
        <Route element={<RequireMember />}>
          <Route path="ai" element={<AiSearchPage />} />
          <Route element={<FittingPhotoScope />}>
            <Route path="fitting" element={<FittingSelectPage />} />
            <Route path="fitting/:productId" element={<FittingPage />} />
          </Route>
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
          <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="products" replace />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="products/new" element={<AdminProductFormPage />} />
          <Route path="products/:productId/edit" element={<AdminProductFormPage />} />
          <Route path="members" element={<AdminMembersPage />} />
          <Route path="members/:memberId" element={<AdminMemberDetailPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="orders/:orderId" element={<AdminOrderDetailPage />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="ai-data" element={<AdminAiDataPage />} />
          <Route path="tags" element={<AdminTagsPage />} />
          <Route path="ai-policy" element={<AdminAiPolicyPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
