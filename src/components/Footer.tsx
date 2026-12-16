// src/components/Footer.tsx
import { Mail, Phone, MapPin, Lock, LogOut, ExternalLink } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <footer id="contact" className="bg-black py-16 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-12">
        
        <div className="col-span-1 md:col-span-2">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-brand-dark flex items-center justify-center border-2 border-brand-red overflow-hidden">
              <img src="/logo.png" alt="ME Logo" className="w-full h-full object-cover" />
            </div>
            <span className="font-bold text-2xl tracking-wider text-white">ME-INELECT</span>
          </div>
          <p className="text-gray-400 mb-6 max-w-sm">
            Votre partenaire de confiance pour le commerce général, l'informatique, le voyage et les formations linguistiques au Cameroun et en Russie.
          </p>
        </div>

        <div>
          <h4 className="text-lg font-bold mb-6 text-brand-yellow">Contactez-nous</h4>
          <ul className="space-y-4 text-gray-400">
            <li className="flex items-start gap-3"><Phone size={18} className="mt-1 text-brand-red" /> +237 658 138 176</li>
            <li className="flex items-start gap-3"><Phone size={18} className="mt-1 text-brand-red" /> +237 673 228 928</li>
            <li className="flex items-start gap-3"><Mail size={18} className="mt-1 text-brand-yellow" /> contact@me-inelect-online.cm</li>
            <li className="flex items-start gap-3"><MapPin size={18} className="mt-1 text-brand-yellow" /> Yaoundé, Cameroun</li>
          </ul>
        </div>

        <div>
          <h4 className="text-lg font-bold mb-6 text-brand-yellow">Nos Plateformes</h4>
          <ul className="space-y-3 text-gray-400">
            {/* ⭐ Sous-domaines externes — nouvel onglet */}
            <li>
              <a 
                href="https://shop.me-inelect-online.cm" 
                target="_blank" 
                rel="noopener noreferrer"
                className="hover:text-brand-red transition inline-flex items-center gap-1"
              >
                🛒 Me_Shop <ExternalLink size={12} />
              </a>
            </li>
            <li>
              <a 
                href="https://paris.me-inelect-online.cm" 
                target="_blank" 
                rel="noopener noreferrer"
                className="hover:text-brand-red transition inline-flex items-center gap-1"
              >
                ⚽ Me2/3Legend <ExternalLink size={12} />
              </a>
            </li>
            
            {/* ⭐ Pages internes */}
            <li>
              <Link to="/restaurant" className="hover:text-brand-red transition">
                🍽️ Me_Restaurant
              </Link>
            </li>
            <li>
              <Link to="/genealogie" className="hover:text-brand-yellow transition font-semibold">
                🧬 Espace Généalogie
              </Link>
            </li>
            
            <li className="mt-4 border-t border-white/10 pt-4">
              {user ? (
                <button onClick={handleLogout}
                  className="flex items-center gap-2 text-red-400 hover:text-red-300 transition text-sm">
                  <LogOut size={16} /> Déconnexion ({user.username})
                </button>
              ) : (
                <Link to="/login"
                  className="flex items-center gap-2 text-gray-500 hover:text-brand-yellow transition text-sm">
                  <Lock size={16} /> Connexion / Inscription
                </Link>
              )}
            </li>
          </ul>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 mt-16 pt-8 border-t border-white/10 text-center text-gray-500 text-sm">
        © {new Date().getFullYear()} ME INELECT. Tous droits réservés.
      </div>
    </footer>
  );
}