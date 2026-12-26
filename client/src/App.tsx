import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { ActivityDetailPage } from './pages/ActivityDetailPage';
import { ActivitySearchPage } from './pages/ActivitySearchPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { BookingConfirmPage } from './pages/BookingConfirmPage';
import { BookingDetailPage } from './pages/BookingDetailPage';
import { CancellationPage } from './pages/CancellationPage';
import { CartPage } from './pages/CartPage';
import { CustomerInfoPage } from './pages/CustomerInfoPage';
import { DestinationsPage } from './pages/DestinationsPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HomePage } from './pages/HomePage';
import { HotelDetailPage } from './pages/HotelDetailPage';
import { HotelResultsPage } from './pages/HotelResultsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { PassengerInfoPage } from './pages/PassengerInfoPage';
import { PaymentPage } from './pages/PaymentPage';
import { ProfilePage } from './pages/ProfilePage';
import { RoomSelectionPage } from './pages/RoomSelectionPage';
import { SupportPage } from './pages/SupportPage';
import { TransferResultsPage } from './pages/TransferResultsPage';
import { TransferSearchPage } from './pages/TransferSearchPage';

export function App() {
  return (
    <CurrencyProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Layout>
              <Routes>
                {/* 1. Homepage */}
                <Route path="/" element={<HomePage />} />
                {/* 2. Destination Search */}
                <Route path="/destinations" element={<DestinationsPage />} />
                {/* 3–5. Hotels */}
                <Route path="/hotels" element={<HotelResultsPage />} />
                <Route path="/hotels/:idOrSlug" element={<HotelDetailPage />} />
                <Route path="/hotels/:idOrSlug/rooms" element={<RoomSelectionPage />} />
                {/* 6–7. Transfers */}
                <Route path="/transfers" element={<TransferSearchPage />} />
                <Route path="/transfers/results" element={<TransferResultsPage />} />
                {/* 8–9. Activities */}
                <Route path="/activities" element={<ActivitySearchPage />} />
                <Route path="/activities/:idOrSlug" element={<ActivityDetailPage />} />
                {/* 10–14. Unified Cart & Checkout */}
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout/passengers" element={<PassengerInfoPage />} />
                <Route path="/checkout/customer" element={<CustomerInfoPage />} />
                <Route path="/checkout/payment" element={<PaymentPage />} />
                <Route path="/bookings/:ref/confirmation" element={<BookingConfirmPage />} />
                {/* 15–17. Bookings & Cancellations */}
                <Route path="/bookings" element={<MyBookingsPage />} />
                <Route path="/bookings/:ref" element={<BookingDetailPage />} />
                <Route path="/bookings/:ref/cancel" element={<CancellationPage />} />
                {/* 18–21. Profile, Auth, Forgot Password, Support */}
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/support" element={<SupportPage />} />
                {/* Back-Office Admin */}
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </CurrencyProvider>
  );
}

export default App;
