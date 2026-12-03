import './App.css';
import HomePage from './components/HomePage';
import ProductsPage from './components/ProductsPage';
import CartPage from './components/CartPage';
import CheckoutPage from './components/CheckoutPage';
import SingleProductPage from './components/SingleProductPage';
import AboutUsPage from './components/AboutUsPage';
import ContactPage from './components/ContactPage';
import AdminLogin from './components/admin/AdminLogin';
import AdminDashboard from './components/admin/AdminDashboard';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigationType } from 'react-router-dom';
import { useEffect, useLayoutEffect } from 'react';
import ApiService from './services/apiService';
import ProductInputForm from './components/admin/ProductInputForm';
import CategoryInputForm from './components/admin/CategoryInputForm';
import RequireAdmin from './components/admin/RequireAdmin';
import AdminComingSoon from './components/admin/AdminComingSoon';
import ProductsList from './components/admin/ProductsList';
import CategoriesList from './components/admin/CategoriesList';
import OrdersList from './components/admin/OrdersList';
import OrderForm from './components/admin/OrderForm';
import BlogsList from './components/admin/BlogsList';
import PriceHistory from './components/admin/PriceHistory';
import AnnouncementsList from './components/admin/AnnouncementsList';
import CustomersList from './components/admin/CustomersList';
import CustomerDetail from './components/admin/CustomerDetail';
import TestimonialsList from './components/admin/TestimonialsList';
import TestimonialForm from './components/admin/TestimonialForm';
import ReviewsList from './components/admin/ReviewsList';
import SiteImagesPage from './components/admin/SiteImagesPage';
import WhatsAppBotPage from './components/admin/WhatsAppBotPage';
import ChangePasswordPage from './components/admin/ChangePasswordPage';
import BlogForm from './components/admin/BlogForm';
import BlogPage from './components/BlogPage';
import BlogPostPage from './components/BlogPostPage';
import LegalPage from './components/LegalPage';
import NotFoundPage from './components/NotFoundPage';
import { PRIVACY, TERMS, REFUND } from './content/legal';
import { useSeo } from './lib/seo';
import './styles/admin.css';

function AppWrapper() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const navigationType = useNavigationType();

  // A new page starts at the top. Back and forward are left to the browser,
  // which returns to where the visitor was on that page.
  useLayoutEffect(() => {
    if (navigationType !== 'POP' && !location.hash) window.scrollTo(0, 0);
  }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Initialize session on app load
  useEffect(() => {
    ApiService.getSessionId();
  }, []);

  // Admin routes use their own layout instead of the shop navbar/footer.
  // Only the login page is public; everything else goes through RequireAdmin.
  if (isAdminRoute) return <AdminRoutes />;

  return (
    <div className="min-h-screen bg-lotus-white" style={{ backgroundColor: 'var(--lotus-white)' }}>
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/product/:id" element={<SingleProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/about" element={<AboutUsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/privacy-policy" element={<LegalPage key="privacy" doc={PRIVACY} />} />
          <Route path="/terms" element={<LegalPage key="terms" doc={TERMS} />} />
          <Route path="/refund-policy" element={<LegalPage key="refund" doc={REFUND} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

// The admin panel is kept out of search results
function AdminRoutes() {
  useSeo({ title: 'Admin', noindex: true });
  // Admin pages use the shop's palette (styles/admin.css); on <body> so menus
  // and dialogs that open outside the page get it too
  useEffect(() => {
    document.body.classList.add('wc-admin');
    return () => document.body.classList.remove('wc-admin');
  }, []);
  return (
    <Routes>
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<RequireAdmin />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="products" element={<ProductsList />} />
        <Route path="products/new" element={<ProductInputForm />} />
        <Route path="products/:productId/edit" element={<ProductInputForm key="edit" />} />
        <Route path="categories" element={<CategoriesList />} />
        <Route path="categories/new" element={<CategoryInputForm />} />
        <Route path="categories/:categoryId/edit" element={<CategoryInputForm key="edit" />} />
        <Route path="orders" element={<OrdersList />} />
        <Route path="orders/new" element={<OrderForm />} />
        <Route path="orders/:orderId/edit" element={<OrderForm key="edit" />} />
        <Route path="prices" element={<PriceHistory />} />
        <Route path="announcements" element={<AnnouncementsList />} />
        <Route path="customers" element={<CustomersList />} />
        <Route path="customers/:customerId" element={<CustomerDetail />} />
        <Route path="reviews" element={<ReviewsList />} />
        <Route path="page-photos" element={<SiteImagesPage />} />
        <Route path="whatsapp" element={<WhatsAppBotPage />} />
        <Route path="password" element={<ChangePasswordPage />} />
        <Route path="testimonials" element={<TestimonialsList />} />
        <Route path="testimonials/new" element={<TestimonialForm />} />
        <Route path="testimonials/:id/edit" element={<TestimonialForm key="edit" />} />
        <Route path="blogs" element={<BlogsList />} />
        <Route path="blogs/new" element={<BlogForm />} />
        <Route path="blogs/:postId/edit" element={<BlogForm key="edit" />} />
        <Route path="createprod" element={<Navigate to="/admin/products/new" replace />} />
        <Route path="*" element={<AdminComingSoon />} />
      </Route>
    </Routes>
  );
}

const App = () => (
  <Router>
    <AppWrapper />
  </Router>
);

export default App;
