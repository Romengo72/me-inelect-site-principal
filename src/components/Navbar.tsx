// src/components/Navbar.tsx
import { useState } from 'react';
import { Menu, X, ShoppingBag, Utensils, Lock, Settings, Dna, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();

  const links = [
    { name: 'Accueil', href: '/' },
    { name: 'Nos Pôles', href: '/#activites' },
    { name: 'Cours', href: '/#langues' },     // ⭐ Raccourci "Cours" au lieu de "Cours de Langues"
    { name: 'Russie', href: '/#russie' },
    { name: 'Contact', href: '/#contact' },
  ];

  return (
    <nav className="fixed w-full z-50 glass border-b border-white/10">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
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

          {/* Menu Desktop — XL uniquement pour éviter le tassement */}
          <div className="hidden xl:flex items-center gap-2">
            
            {/* Liens de navigation (petite taille mais lisibles) */}
            {links.map((link) => (
              <a 
                key={link.name} 
                href={link.href} 
                className="text-xs font-medium hover:text-brand-yellow transition-colors px-2 py-1 whitespace-nowrap"
              >
                {link.name}
              </a>
            ))}

            {/* Séparateur */}
            <div className="w-px h-6 bg-white/20 mx-1"></div>

            {/* Généalogie (page interne) */}
            <Link 
              to="/genealogie" 
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-full font-semibold text-xs transition-all hover:scale-105 whitespace-nowrap"
            >
              <Dna size={14} /> Généalogie
            </Link>

            {/* Me_Restaurant (page interne) */}
            <Link 
              to="/restaurant" 
              className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded-full font-semibold text-xs transition-all hover:scale-105 whitespace-nowrap"
            >
              <Utensils size={14} /> Restaurant
            </Link>

            {/* Me_Shop (nouvel onglet) */}
            <a 
              href="https://shop.me-inelect-online.cm" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-brand-red hover:bg-red-700 text-white px-3 py-1.5 rounded-full font-semibold text-xs transition-all shadow-glow-red hover:scale-105 whitespace-nowrap"
            >
              <ShoppingBag size={14} /> Me_Shop <ExternalLink size={10} />
            </a>

            {/* Me2/3Legend (nouvel onglet) */}
            <a 
              href="https://paris.me-inelect-online.cm" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white px-3 py-1.5 rounded-full font-semibold text-xs transition-all hover:scale-105 whitespace-nowrap"
            >
              ⚽ Me2/3Legend <ExternalLink size={10} />
            </a>

            {/* Icônes staff */}
            {user?.is_staff && (
              <Link 
                to="/admin-dashboard" 
                className="flex items-center text-brand-yellow hover:text-yellow-400 transition-colors p-1.5 rounded-full hover:bg-white/5"
                title="Tableau de bord admin"
              >
                <Settings size={16} />
              </Link>
            )}

            <Link 
              to="/employes/chat" 
              title="Portail Employés"
              className="text-gray-400 hover:text-brand-yellow transition-colors p-1.5 rounded-full hover:bg-white/5"
            >
              <Lock size={16} />
            </Link>
          </div>

          {/* Menu Desktop — LG (tablette) : version condensée */}
          <div className="hidden lg:flex xl:hidden items-center gap-2">
            {links.slice(0, 3).map((link) => (
              <a 
                key={link.name} 
                href={link.href} 
                className="text-xs font-medium hover:text-brand-yellow transition-colors px-1"
              >
                {link.name}
              </a>
            ))}
            
            <Link to="/genealogie" className="bg-blue-600 text-white px-2.5 py-1 rounded-full text-xs font-semibold">
              🧬
            </Link>
            <Link to="/restaurant" className="bg-orange-500 text-white px-2.5 py-1 rounded-full text-xs font-semibold">
              🍽️
            </Link>
            <a 
              href="https://shop.me-inelect-online.cm" 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-brand-red text-white px-2.5 py-1 rounded-full text-xs font-semibold"
            >
              🛒
            </a>
            <a 
              href="https://paris.me-inelect-online.cm" 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-purple-600 text-white px-2.5 py-1 rounded-full text-xs font-semibold"
            >
              ⚽
            </a>

            {user?.is_staff && (
              <Link to="/admin-dashboard" className="text-brand-yellow p-1.5" title="Admin">
                <Settings size={16} />
              </Link>
            )}
            <Link to="/employes/chat" className="text-gray-400 p-1.5" title="Portail Employés">
              <Lock size={16} />
            </Link>
          </div>

          {/* Menu mobile (hamburger) */}
          <div className="lg:hidden flex items-center">
            <button 
              onClick={() => setIsOpen(!isOpen)} 
              className="text-brand-light hover:text-brand-yellow"
            >
              {isOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {/* Menu mobile déroulant */}
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="lg:hidden glass absolute w-full border-b border-white/10"
        >
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {links.map((link) => (
              <a 
                key={link.name} 
                href={link.href} 
                onClick={() => setIsOpen(false)}
                className="block px-3 py-2 text-base font-medium hover:text-brand-yellow hover:bg-white/5 rounded-md"
              >
                {link.name}
              </a>
            ))}

            <Link 
              to="/genealogie" 
              onClick={() => setIsOpen(false)}
              className="block mt-2 text-center bg-blue-600 text-white px-3 py-2 rounded-md font-bold"
            >
              🧬 Généalogie
            </Link>
            <Link 
              to="/restaurant" 
              onClick={() => setIsOpen(false)}
              className="block mt-2 text-center bg-orange-500 text-white px-3 py-2 rounded-md font-bold"
            >
              🍽️ Me_Restaurant
            </Link>
            <a 
              href="https://shop.me-inelect-online.cm" 
              target="_blank" 
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="block mt-2 text-center bg-brand-red text-white px-3 py-2 rounded-md font-bold"
            >
              🛒 Me_Shop ↗
            </a>
            <a 
              href="https://paris.me-inelect-online.cm" 
              target="_blank" 
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="block mt-2 text-center bg-purple-600 text-white px-3 py-2 rounded-md font-bold"
            >
              ⚽ Me2/3Legend ↗
            </a>

            {user?.is_staff && (
              <>
                <Link 
                  to="/admin-dashboard" 
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-base font-medium text-brand-yellow hover:bg-white/5 rounded-md"
                >
                  <Settings size={18} /> Tableau de Bord
                </Link>
                <Link 
                  to="/employes/chat" 
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-base font-medium text-gray-400 hover:text-brand-yellow hover:bg-white/5 rounded-md"
                >
                  <Lock size={18} /> Portail Employés
                </Link>
              </>
            )}
          </div>
        </motion.div>
      )}
    </nav>
  );
}