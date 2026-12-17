// src/components/Navbar.tsx
import { useState } from 'react';
import {
  Menu, X, Home, Globe, Dna, Utensils, ShoppingBag,
  Trophy, Lock, ExternalLink, Settings,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// ⭐ Design uniforme pour TOUS les onglets
const tabClass =
  'flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-all hover:scale-105 whitespace-nowrap';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();

  const isStaff = !!user?.is_staff;

  return (
    <nav className="fixed w-full z-50 glass border-b border-white/10">
      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">

          {/* Logo */}
          <Link to="/" className="flex-shrink-0 flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-brand-dark flex items-center justify-center border-2 border-brand-red shadow-glow-red overflow-hidden">
              <img src="/logo.png" alt="ME Logo" className="w-full h-full object-cover" />
            </div>
            <span className="font-bold text-xl tracking-wider text-brand-light hidden sm:inline">
              ME-INELECT
            </span>
          </Link>

          {/* Desktop Menu — 7 onglets uniformes */}
          <div className="hidden xl:flex items-center gap-1.5">
            <Link to="/" className={`${tabClass} bg-white/10 text-white hover:bg-white/20`}>
              <Home size={14} /> Me_Accueil
            </Link>

            <a href="/#russie" className={`${tabClass} bg-white/10 text-white hover:bg-white/20`}>
              <Globe size={14} /> Me_Russie
            </a>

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

            <Link to={isStaff ? '/employes/chat' : '/login'}
                  className={`${tabClass} bg-green-600 text-white hover:bg-green-700`}>
              <Lock size={14} /> Me_Portail
            </Link>

            {isStaff && (
              <Link to="/admin-dashboard"
                    title="Dashboard admin"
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
            <Link to="/" onClick={() => setIsOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md bg-white/10 text-white">
              <Home size={16} /> Me_Accueil
            </Link>
            <a href="/#russie" onClick={() => setIsOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded-md bg-white/10 text-white">
              <Globe size={16} /> Me_Russie
            </a>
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
            <Link to={isStaff ? '/employes/chat' : '/login'} onClick={() => setIsOpen(false)}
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