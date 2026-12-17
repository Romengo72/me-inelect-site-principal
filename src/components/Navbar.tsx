// src/components/Navbar.tsx
import { useState } from 'react';
import {
  Menu, X, Home, Globe, Dna, Utensils, ShoppingBag,
  Trophy, Lock, ExternalLink, Settings,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SpinningLogo from './SpinningLogo';

const tabClass =
  'flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-all hover:scale-105 whitespace-nowrap';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isStaff = !!user?.is_staff;

  // ⭐ Scroll vers la section Russie (avec navigation si nécessaire)
  const goToRussia = () => {
    const scroll = () => {
      const el = document.getElementById('russie');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (location.pathname === '/') {
      scroll();
    } else {
      navigate('/');
      setTimeout(scroll, 400);
    }
    setIsOpen(false);
  };

  return (
    <nav className="fixed w-full z-50 glass border-b border-white/10">
      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">

          {/* Logo avec effet coin-spin */}
          <Link to="/" className="flex-shrink-0 flex items-center gap-2">
            <SpinningLogo size={40} duration={10} className="shadow-glow-red" />
            <span className="font-bold text-xl tracking-wider text-brand-light hidden sm:inline">
              ME-INELECT
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden xl:flex items-center gap-1.5">
            <Link to="/" className={`${tabClass} bg-teal-600 text-white hover:bg-teal-700`}>
              <Home size={14} /> Me_Accueil
            </Link>

            {/* ⭐ Me_Russie — scroll vers la section (plus de <a href="/#russie">) */}
            <button onClick={goToRussia} className={`${tabClass} bg-red-600 text-white hover:bg-red-700`}>
              <Globe size={14} /> Me_Russie
            </button>

            <Link to="/genealogie" className={`${tabClass} bg-blue-600 text-white hover:bg-blue-700`}>
              <Dna size={14} /> Me_Généalogie
            </Link>

            <Link to="/restaurant" className={`${tabClass} bg-orange-500 text-white hover:bg-orange-600`}>
              <Utensils size={14} /> Me_Restaurant
            </Link>

            <a href="https://shop.me-inelect-online.cm"
               target="_blank" rel="noopener noreferrer"
               className={`${tabClass} bg-brand-red text-white hover:bg-red-700 shadow-glow-red`}>
              <ShoppingBag size={14} /> Me_Shop <ExternalLink size={10} />
            </a>

            <a href="https://paris.me-inelect-online.cm"
               target="_blank" rel="noopener noreferrer"
               className={`${tabClass} bg-purple-600 text-white hover:bg-purple-700`}>
              <Trophy size={14} /> Me2/3Legend <ExternalLink size={10} />
            </a>

            {/* ⭐ Me_Portail — TOUJOURS vers /employes/chat */}
            {/*    ProtectedRoute gère la redirection vers /login si non connecté, */}
            {/*    ou vers / si non-staff. Après login, l'utilisateur revient ici. */}
            <Link to="/employes/chat"
                  className={`${tabClass} bg-green-600 text-white hover:bg-green-700`}>
              <Lock size={14} /> Me_Portail
            </Link>

            {isStaff && (
              <Link to="/admin-dashboard" title="Dashboard admin"
                    className="p-1.5 rounded-full hover:bg-white/5 text-brand-yellow transition-colors">
                <Settings size={16} />
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="xl:hidden flex items-center">
            <button onClick={() => setIsOpen(!isOpen)}
                    className="text-brand-light hover:text-brand-yellow">
              {isOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
                    className="xl:hidden glass absolute w-full border-b border-white/10">
          <div className="px-3 pt-2 pb-3 space-y-2">
            <Link to="/" onClick={() => setIsOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md bg-teal-600 text-white">
              <Home size={16} /> Me_Accueil
            </Link>
            <button onClick={goToRussia} className="flex items-center gap-2 px-3 py-2 rounded-md bg-red-600 text-white w-full text-left">
              <Globe size={16} /> Me_Russie
            </button>
            <Link to="/genealogie" onClick={() => setIsOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md bg-blue-600 text-white">
              <Dna size={16} /> Me_Généalogie
            </Link>
            <Link to="/restaurant" onClick={() => setIsOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md bg-orange-500 text-white">
              <Utensils size={16} /> Me_Restaurant
            </Link>
            <a href="https://shop.me-inelect-online.cm" target="_blank" rel="noopener noreferrer"
               onClick={() => setIsOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md bg-brand-red text-white">
              <ShoppingBag size={16} /> Me_Shop ↗
            </a>
            <a href="https://paris.me-inelect-online.cm" target="_blank" rel="noopener noreferrer"
               onClick={() => setIsOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md bg-purple-600 text-white">
              <Trophy size={16} /> Me2/3Legend ↗
            </a>
            <Link to="/employes/chat" onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-md bg-green-600 text-white">
              <Lock size={16} /> Me_Portail
            </Link>
            {isStaff && (
              <Link to="/admin-dashboard" onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-md bg-brand-yellow text-brand-dark font-bold">
                <Settings size={16} /> Tableau de bord
              </Link>
            )}
          </div>
        </motion.div>
      )}
    </nav>
  );
}