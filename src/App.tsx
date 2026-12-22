// src/App.tsx
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, Suspense, lazy } from 'react';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Activities from './components/Activities';
import RussiaBranch from './components/RussiaBranch';
import Footer from './components/Footer';
import ChatbotWidget from './components/ChatbotWidget';
import ProtectedRoute from './components/ProtectedRoute';
import AdZone from './components/AdZone';
import AdvertiserBand from './components/AdvertiserBand';
import PoleNewsSection from './components/PoleNewsSection';
import ContactForm from './components/ContactForm';
import { apiClient } from './api/client';

const EmployeeChat = lazy(() => import('./pages/EmployeeChat'));
const Genealogie = lazy(() => import('./pages/Genealogie'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const GestionnaireDashboard = lazy(() => import('./pages/GestionnaireDashboard'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Restaurant = lazy(() => import('./pages/Restaurant'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const MeAds = lazy(() => import('./pages/MeAds'));
const SearchResults = lazy(() => import('./pages/SearchResults'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function VisitTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    const tracked = sessionStorage.getItem('me_visit_tracked');
    if (!tracked) {
      apiClient.post('/api/comptes/track-visit/', { path: pathname })
        .then(() => sessionStorage.setItem('me_visit_tracked', '1'))
        .catch(() => {});
    }
  }, [pathname]);
  return null;
}

function LoadingPage() {
  return (
    <div className="min-h-screen bg-brand-dark flex items-center justify-center text-white">
      <div className="w-12 h-12 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  const hideWidget =
    location.pathname === '/employes/chat' ||
    location.pathname === '/admin-dashboard' ||
    location.pathname === '/gestionnaire-dashboard' ||
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname.startsWith('/verify-email');

  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      <VisitTracker />
      <Navbar />
      <main className="flex-grow">
        <Suspense fallback={<LoadingPage />}>
          <Routes>
            <Route path="/" element={
              <>
                <Hero />
                <AdZone position="hero" />
                <Activities />
                <AdZone position="middle" />
                <PoleNewsSection />
                <AdvertiserBand />
                <RussiaBranch />
                <ContactForm />
                <AdZone position="bottom" />
              </>
            } />
            <Route path="/recherche" element={<SearchResults />} />
            <Route path="/restaurant" element={<Restaurant />} />
            <Route path="/me-ads" element={<MeAds />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email/:key" element={<VerifyEmail />} />
            <Route path="/genealogie" element={<Genealogie />} />
            <Route path="/admin-dashboard" element={
              <ProtectedRoute requireStaff={true}>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/gestionnaire-dashboard" element={
              <ProtectedRoute requireStaff={true}>
                <GestionnaireDashboard />
              </ProtectedRoute>
            } />
            <Route path="/employes/chat" element={
              <ProtectedRoute requireEmployee={true}>
                <EmployeeChat />
              </ProtectedRoute>
            } />
          </Routes>
        </Suspense>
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