// src/pages/Register.tsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { User, Mail, Lock } from 'lucide-react';

export default function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password1, setPassword1] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password1 !== password2) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    try {
      await register(username, email, password1, password2);
      setSuccess(true);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err: any) {
  const data = err.response?.data;
  if (data) {
    const messages = Object.entries(data).map(([field, value]) => {
      const msg = Array.isArray(value) ? value.join(', ') : String(value);
      return `${field}: ${msg}`;
    });
    setError(messages.join(' | '));
  } else {
    setError("Erreur lors de l'inscription.");
  }
}
  };

  return (
    <div className="min-h-screen bg-brand-dark pt-32 pb-20 flex items-center justify-center px-4">
      <div className="glass-card p-8 rounded-2xl w-full max-w-md border border-white/10">
        <h2 className="text-2xl font-bold text-white text-center mb-2">Créer un compte</h2>
        <p className="text-center text-gray-400 text-sm mb-6">Gratuit — Accès à la généalogie ensuite</p>
        
        {error && (
          <div className="bg-red-500/20 text-red-300 p-3 rounded-lg mb-4 text-sm text-center border border-red-500/30">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-500/20 text-green-300 p-3 rounded-lg mb-4 text-sm text-center border border-green-500/30">
            ✅ Compte créé ! Redirection vers la connexion...
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm text-gray-400 block mb-1">Nom d'utilisateur</label>
            <div className="relative">
              <User className="absolute left-3 top-3 text-gray-500" size={20} />
              <input type="text" value={username} onChange={e => setUsername(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow" required />
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-400 block mb-1">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 text-gray-500" size={20} />
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow" required />
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-400 block mb-1">Mot de passe</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-500" size={20} />
              <input type="password" value={password1} onChange={e => setPassword1(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow" required />
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-400 block mb-1">Confirmer le mot de passe</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-500" size={20} />
              <input type="password" value={password2} onChange={e => setPassword2(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:border-brand-yellow" required />
            </div>
          </div>
          <button type="submit" className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold py-3 rounded-xl transition-all">
            Créer mon compte
          </button>
        </form>

        <p className="text-center text-gray-400 text-sm mt-6">
          Déjà inscrit ?{' '}
          <Link to="/login" className="text-brand-yellow hover:underline">Se connecter</Link>
        </p>
      </div>
    </div>
  );
}