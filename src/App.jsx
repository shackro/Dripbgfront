import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useCallback, useMemo, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';

// Layout & Widgets
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import OperationsGuard from './components/layout/OperationsGuard';
import CartPipeline from './components/cart/CartPipeline';
import FoodAvatarWidget from './components/widgets/FoodAvatarWidget';
import { FooterSkeleton, NavbarSkeleton } from './components/layout/PageShellSkeleton';
import PageLoadingContext from './context/PageLoadingContext';
// import AIChatbotWidget from './components/widgets/AIChatbotWidget';

// Pages
import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import DishPage from './pages/DishPage';
import TablePage from './pages/TablePage';
import BrandPage from './pages/BrandPage';
import StaffDashboard from './pages/StaffDashboard';
import StaffLogin from './pages/StaffLogin';
import KitchenDisplay from './pages/KitchenDisplay';
import AdminDashboard from './pages/AdminDashboard';
import MenuCatalogPanel from './pages/MenuCatalogPanel';
import OrdersPage from './pages/OrdersPage';
import ReceiptPage from './pages/ReceiptPage';

// Context
import { CurrencyProvider } from './context/CurrencyContext';
import { ThemeProvider } from './context/ThemeContext';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <CurrencyProvider>
          <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <AppRoutes />
          </Router>
        </CurrencyProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

function AppRoutes() {
  const location = useLocation();
  const [readyPath, setReadyPath] = useState(null);
  const isOperationsRoute = ['/staff', '/admin', '/cms-settings', '/kitchen'].some((path) => (
    location.pathname === path || location.pathname.startsWith(`${path}/`)
  ));
  const hasAsyncPage = location.pathname === '/'
    || location.pathname === '/menu'
    || location.pathname.startsWith('/dish/');
  const isPageLoading = !isOperationsRoute && hasAsyncPage && readyPath !== location.pathname;
  const markPageLoading = useCallback(() => setReadyPath(null), []);
  const markPageReady = useCallback(() => setReadyPath(location.pathname), [location.pathname]);
  const pageLoadingContext = useMemo(() => ({
    markPageLoading,
    markPageReady,
  }), [markPageLoading, markPageReady]);

  return (
    <PageLoadingContext.Provider value={pageLoadingContext}>
      <div className="min-h-screen bg-[#f4f0e6] font-sans text-stone-900 transition-colors duration-300 dark:bg-neutral-950 dark:text-neutral-50">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="flex min-h-screen flex-col"
        >
          {!isOperationsRoute && (isPageLoading ? <NavbarSkeleton /> : <Navbar />)}

          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/brand" element={<BrandPage />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/dish/:id" element={<DishPage />} />
              <Route path="/cart" element={<Navigate to="/" replace />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/receipt/:orderId" element={<ReceiptPage />} />
              <Route path="/table/:tableId" element={<TablePage />} />
              <Route path="/staff" element={<OperationsGuard roles={['owner', 'manager', 'cashier', 'kitchen']} screen="staff"><StaffDashboard /></OperationsGuard>} />
              <Route path="/staff/login" element={<StaffLogin />} />
              <Route path="/kitchen" element={<OperationsGuard roles={['owner', 'manager', 'cashier', 'kitchen']} screen="kitchen"><KitchenDisplay /></OperationsGuard>} />
              <Route path="/admin" element={<OperationsGuard roles={['owner', 'manager']} screen="admin"><AdminDashboard /></OperationsGuard>} />
              <Route path="/admin/catalog" element={<OperationsGuard roles={['owner', 'manager', 'admin']} screen="admin"><MenuCatalogPanel /></OperationsGuard>} />
              <Route path="/cms-settings" element={<Navigate to="/admin/catalog" replace />} />
            </Routes>
          </main>

          {!isOperationsRoute && (isPageLoading ? <FooterSkeleton /> : <Footer />)}
        </motion.div>

        {!isOperationsRoute && !isPageLoading && (
          <>
            <CartPipeline />
            <FoodAvatarWidget />
          </>
        )}
      </div>
    </PageLoadingContext.Provider>
  );
}