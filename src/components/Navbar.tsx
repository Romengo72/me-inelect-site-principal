// src/components/Navbar.tsx
import { useState } from 'react';
import {
  Menu, X, Home, Globe, Dna, Utensils, ShoppingBag,
  Trophy, Lock, ExternalLink, Settings, Megaphone, LogIn, LogOut, UserCircle,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SpinningLogo from './SpinningLogo';

const tabClass =
  'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all hover:scale-105 whitespace-nowrap';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isStaff = !!user?.is_staff;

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

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setIsOpen(false);
  };

  return (
    <nav className="fixed w-full z-50 glass border-b border-white/10">
      <div className="max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between h-20">

          {/* Logo */}
          <Link to="/" className="flex-shrink-0 flex items-center gap-2">
            <SpinningLogo size={40} duration={10} className="shadow-glow-red" />
            <span className="font-bold text-lg tracking-wider text-brand-light hidden lg:inline">
              ME-INELECT
            </span>
          </Link>

          {/* Desktop Menu — 9 onglets compacts */}
          <div className="hidden xl:flex items-center gap-1">
            <Link to="/" className={`${tabClass} bg-teal-600 text-white hover:bg-teal-700`}>
              <Home size={12} /> Me_Accueil
            </Link>

            <button onClick={goToRussia} className={`${tabClass} bg-red-600 text-white hover:bg-red-700`}>
              <Globe size={12} /> Me_Russie
            </button>

            <Link to="/genealogie" className={`${tabClass} bg-blue-600 text-white hover:bg-blue-700`}>
              <Dna size={12} /> Me_Généalogie
            </Link>

            <Link to="/restaurant" className={`${tabClass} bg-orange-500 text-white hover:bg-orange-600`}>
              <Utensils size={12} /> Me_Restaurant
            </Link>

            <Link to="/me-ads" className={`${tabClass} bg-indigo-600 text-white hover:bg-indigo-700`}>
              <Megaphone size={12} /> Me_Ads
            </Link>

            <a href="https://shop.me-inelect-online.cm"
               target="_blank" rel="noopener noreferrer"
               className={`${tabClass} bg-brand-red text-white hover:bg-red-700 shadow-glow-red`}>
              <ShoppingBag size={12} /> Me_Shop <ExternalLink size={9} />
            </a>

            <a href="https://paris.me-inelect-online.cm"
               target="_blank" rel="noopener noreferrer"
               className={`${tabClass} bg-purple-600 text-white hover:bg-purple-700`}>
              <Trophy size={12} /> Me2/3Legend <ExternalLink size={9} />
            </a>

            <Link to="/employes/chat"
                  className={`${tabClass} bg-green-600 text-white hover:bg-green-700`}>
              <Lock size={12} /> Me_Portail
            </Link>

            {isStaff && (
              <Link to="/admin-dashboard" title="Dashboard admin"
                    className="p-1.5 rounded-full hover:bg-white/5 text-brand-yellow transition-colors">
                <Settings size={15} />
              </Link>
            )}

            {/* ⭐ Séparateur */}
            <div className="w-px h-5 bg-white/20 mx-1"></div>

            {/* ⭐ Connexion / Inscription OU compte connecté */}
            {user ? (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/5 border border-white/10">
                  <UserCircle size={14} className="text-brand-yellow" />
                  <span className="text-[11px] font-semibold text-white max-w-[80px] truncate">
                    {user.username}
                  </span>
                </div>
                <button onClick={handleLogout} title="Déconnexion"
                        className="p-1.5 rounded-full hover:bg-red-500/10 text-red-400 transition-colors">
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <Link to="/login"
                    className={`${tabClass} bg-brand-yellow text-brand-dark hover:bg-yellow-400 shadow-glow-yellow`}>
                <LogIn size={12} /> Connexion / Inscription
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

            {/* Auth section en haut */}
            {user ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-md bg-white/5 mb-2">
                <div className="flex items-center gap-2">
                  <UserCircle size={18} className="text-brand-yellow" />
                  <span className="font-semibold text-white text-sm">{user.username}</span>
                </div>
                <button onClick={handleLogout}
                        className="flex items-center gap-1.5 text-red-400 text-sm">
                  <LogOut size={14} /> Déconnexion
                </button>
              </div>
            ) : (
              <Link to="/login" onClick={() => setIsOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-brand-yellow text-brand-dark font-bold">
                <LogIn size={16} /> Connexion / Inscription
              </Link>
            )}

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
            <Link to="/me-ads" onClick={() => setIsOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md bg-indigo-600 text-white">
              <Megaphone size={16} /> Me_Ads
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