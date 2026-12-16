// src/pages/Login.tsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Lock, User } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // ⭐ Nettoyer tout ancien token avant le login
    localStorage.removeItem('access_token');

    try {
      const userData = await login(username, password);
      
      if (location.state?.from) {
        navigate(location.state.from);
      } else if (userData.is_staff) {
        navigate('/admin-dashboard');
      } else {
        navigate('/genealogie');
      }
    } catch (err: any) {
      // ⭐ Afficher la VRAIE erreur Django (pas un message générique)
      const data = err.response?.data;
      if (data?.non_field_errors) {
        setError(data.non_field_errors[0]);
      } else if (data?.detail) {
        setError(data.detail);
      } else if (data && typeof data === 'object') {
        const firstError = Object.values(data)[0];
        setError(Array.isArray(firstError) ? firstError[0] : String(firstError));
      } else if (err.code === 'ECONNABORTED') {
        setError("Le serveur met trop de temps à répondre. Réessayez.");
      } else {
        setError('Identifiants incorrects ou serveur indisponible.');
      }
    }
  };

  // ... reste du JSX inchangé

  return (
    <div className="min-h-screen bg-brand-dark pt-32 pb-20 flex items-center justify-center px-4">
      <div className="glass-card p-8 rounded-2xl w-full max-w-md border border-white/10">
        <h2 className="text-2xl font-bold text-white text-center mb-2">Connexion</h2>
        <p className="text-center text-gray-400 text-sm mb-6">Espace client ou employé</p>
        
        {error && (
          <div className="bg-red-500/20 text-red-300 p-3 rounded-lg mb-4 text-sm text-center border border-red-500/30">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm text-gray-400 block mb-1">Nom d'utilisateur</label>
            <div className="relative">
              <User className="absolute left-3 top-3 text-gray-500" size={20} />
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                required
              />
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-400 block mb-1">Mot de passe</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-500" size={20} />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                required
              />
            </div>
          </div>
          <button type="submit" className="w-full bg-brand-red hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-all">
            Se connecter
          </button>
        </form>

        <p className="text-center text-gray-400 text-sm mt-6">
          Pas encore de compte ?{' '}
          <Link to="/register" className="text-brand-yellow hover:underline">
            Créer un compte gratuit
          </Link>
        </p>
      </div>
    </div>
  );
}