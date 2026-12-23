import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/admin/AdminLayout.jsx'
import { Layout } from './components/common/Layout.jsx'
import { FittingPhotoScope } from './components/fitting/FittingPhotoScope.jsx'
import { MyLayout } from './components/my/MyLayout.jsx'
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
import AiSearchPage from './pages/ai/AiSearchPage.jsx'
import LoginPage from './pages/auth/LoginPage.jsx'
import SignupPage from './pages/auth/SignupPage.jsx'
import CartPage from './pages/cart/CartPage.jsx'
import NotFoundPage from './pages/common/NotFoundPage.jsx'
import FittingPage from './pages/fitting/FittingPage.jsx'
import FittingSelectPage from './pages/fitting/FittingSelectPage.jsx'
import PlacementPage from './pages/placement/PlacementPage.jsx'
import PlacementSelectPage from './pages/placement/PlacementSelectPage.jsx'
import PrivacyPage from './pages/policy/PrivacyPage.jsx'
import TermsPage from './pages/policy/TermsPage.jsx'
import HomePage from './pages/home/HomePage.jsx'
import AddressesPage from './pages/my/AddressesPage.jsx'
import MyPage from './pages/my/MyPage.jsx'
import OrderCancelPage from './pages/my/OrderCancelPage.jsx'
import OrderDetailPage from './pages/my/OrderDetailPage.jsx'
import OrdersPage from './pages/my/OrdersPage.jsx'
import ProfileEditPage from './pages/my/ProfileEditPage.jsx'
import ReviewPage from './pages/my/ReviewPage.jsx'
import WishlistPage from './pages/my/WishlistPage.jsx'
import CheckoutPage from './pages/order/CheckoutPage.jsx'
import OrderCompletePage from './pages/order/OrderCompletePage.jsx'
import ProductDetailPage from './pages/product/ProductDetailPage.jsx'
import ProductListPage from './pages/product/ProductListPage.jsx'
import { RequireAdmin } from './routes/RequireAdmin.jsx'
import { RequireMember } from './routes/RequireMember.jsx'

// 화면 ID는 「화면 순서도」, 기능 ID는 「기능명세서」 기준.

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
        <Route path="terms" element={<TermsPage />} />
        <Route path="privacy" element={<PrivacyPage />} />

        {/* 회원 전용 */}
        <Route element={<RequireMember />}>
          <Route path="ai" element={<AiSearchPage />} />
          <Route element={<FittingPhotoScope />}>
            <Route path="fitting" element={<FittingSelectPage />} />
            <Route path="fitting/:productId" element={<FittingPage />} />
          </Route>
          <Route path="placement" element={<PlacementSelectPage />} />
          <Route path="placement/:productId" element={<PlacementPage />} />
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
          <Route index element={<Navigate to="dashboard" replace />} />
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
