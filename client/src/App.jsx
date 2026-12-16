import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import { PageLoader } from './components/ui/Spinner';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import Bag from './pages/Bag';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import OrderLookup from './pages/OrderLookup';
import SewingClasses from './pages/SewingClasses';
import ClassBooked from './pages/ClassBooked';
import Wishlist from './pages/Wishlist';
import OurStory from './pages/OurStory';
import Contact from './pages/Contact';
import CustomEnquiry from './pages/CustomEnquiry';
import { PrivacyPolicy, Terms } from './pages/Policies';
import Account from './pages/Account';
import WebDevelopment from './pages/WebDevelopment';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/admin/ProtectedRoute';

const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminProducts = lazy(() => import('./pages/admin/Products'));
const ProductForm = lazy(() => import('./pages/admin/ProductForm'));
const AdminCategories = lazy(() => import('./pages/admin/Categories'));
const Enquiries = lazy(() => import('./pages/admin/Enquiries'));
const Subscribers = lazy(() => import('./pages/admin/Subscribers'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));
const AdminEmails = lazy(() => import('./pages/admin/EmailSettings'));
const AdminOrders = lazy(() => import('./pages/admin/Orders'));
const AdminClasses = lazy(() => import('./pages/admin/Classes'));
const AdminPromoCodes = lazy(() => import('./pages/admin/PromoCodes'));
const AdminAnalytics = lazy(() => import('./pages/admin/Analytics'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:slug" element={<ProductDetail />} />
        <Route path="bag" element={<Bag />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order/success" element={<OrderSuccess />} />
        <Route path="orders/track" element={<OrderLookup />} />
        <Route path="sewing-classes" element={<SewingClasses />} />
        <Route path="sewing-classes/booked" element={<ClassBooked />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="our-story" element={<OurStory />} />
        <Route path="contact" element={<Contact />} />
        <Route path="custom-order" element={<CustomEnquiry />} />
        <Route path="privacy-policy" element={<PrivacyPolicy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="web-development" element={<WebDevelopment />} />
        <Route path="fixhance" element={<WebDevelopment />} />
        <Route path="account" element={<Account />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        path="admin"
        element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}>
              <AdminLayout />
            </Suspense>
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="classes" element={<AdminClasses />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="promo-codes" element={<AdminPromoCodes />} />
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="subscribers" element={<Subscribers />} />
        <Route path="emails" element={<AdminEmails />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>
    </Routes>
  );
}
