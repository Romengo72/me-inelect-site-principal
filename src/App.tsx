// src/App.tsx
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Activities from './components/Activities';
import RussiaBranch from './components/RussiaBranch';
import Footer from './components/Footer';
import ChatbotWidget from './components/ChatbotWidget';
import ProtectedRoute from './components/ProtectedRoute';
import EmployeeChat from './pages/EmployeeChat';
import Genealogie from './pages/Genealogie';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import Restaurant from './pages/Restaurant';
import VerifyEmail from './pages/VerifyEmail';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function AppContent() {
  const location = useLocation();
  const hideWidget =
    location.pathname === '/employes/chat' ||
    location.pathname === '/admin-dashboard' ||
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname.startsWith('/verify-email');

  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<><Hero /><Activities /><RussiaBranch /></>} />
          <Route path="/restaurant" element={<Restaurant />} />

          {/* Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* ⭐ Vérification d'email (lien reçu par email) */}
          <Route path="/verify-email/:key" element={<VerifyEmail />} />

          {/* ⭐ Généalogie : page PUBLIQUE (pitch + prix visibles par tous) */}
          <Route path="/genealogie" element={<Genealogie />} />

          {/* Admin : réservé aux staff */}
          <Route path="/admin-dashboard" element={
            <ProtectedRoute requireStaff={true}>
              <AdminDashboard />
            </ProtectedRoute>
          } />

          {/* Chat employés : réservé aux staff */}
          <Route path="/employes/chat" element={
            <ProtectedRoute requireStaff={true}>
              <EmployeeChat />
            </ProtectedRoute>
          } />
        </Routes>
      </main>
      <Footer />
      {!hideWidget && <ChatbotWidget />}
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}