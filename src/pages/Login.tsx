// src/pages/Login.tsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Lock, User, AlertCircle, Loader, Eye, EyeOff, CheckCircle } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // ⭐ Validation client avant envoi
  const validate = (): boolean => {
    const errs: { username?: string; password?: string } = {};
    if (!username.trim()) errs.username = "Nom d'utilisateur requis";
    else if (username.trim().length < 2) errs.username = "Nom d'utilisateur trop court";
    if (!password) errs.password = 'Mot de passe requis';
    else if (password.length < 4) errs.password = 'Mot de passe trop court';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // ⭐ Extraction d'un message d'erreur lisible depuis la réponse API
  const extractErrorMessage = (err: any): string => {
    // 1. Erreur réseau (pas de réponse)
    if (!err.response) {
      if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
        return 'Le serveur met trop de temps à répondre. Vérifiez votre connexion.';
      }
      return 'Serveur indisponible. Vérifiez votre connexion internet et réessayez.';
    }

    const status = err.response.status;
    const data = err.response.data;

    // 2. Identifiants invalides
    if (data?.non_field_errors) {
      const msg = Array.isArray(data.non_field_errors)
        ? data.non_field_errors[0]
        : String(data.non_field_errors);
      if (msg.toLowerCase().includes('unable to log in') ||
          msg.toLowerCase().includes('invalid') ||
          msg.toLowerCase().includes('credentials')) {
        return 'Nom d\'utilisateur ou mot de passe incorrect.';
      }
      return msg;
    }

    // 3. Compte non vérifié
    if (data?.email) {
      const msg = Array.isArray(data.email) ? data.email[0] : String(data.email);
      if (msg.toLowerCase().includes('verify') || msg.toLowerCase().includes('verified')) {
        return 'Votre compte n\'est pas encore vérifié. Cliquez sur le lien reçu par email.';
      }
      return msg;
    }

    // 4. Compte désactivé
    if (data?.detail && data.detail.toLowerCase().includes('disabled')) {
      return 'Votre compte est désactivé. Contactez un administrateur.';
    }

    // 5. Rate limiting
    if (status === 429) {
      return 'Trop de tentatives de connexion. Réessayez dans quelques minutes.';
    }

    // 6. Non autorisé
    if (status === 401 || status === 403) {
      return data?.detail || 'Accès refusé. Vérifiez vos identifiants.';
    }

    // 7. Erreur serveur
    if (status >= 500) {
      return 'Erreur du serveur. Réessayez plus tard ou contactez le support.';
    }

    // 8. Autres champs
    if (data && typeof data === 'object') {
      const firstError = Object.values(data)[0];
      if (Array.isArray(firstError)) return String(firstError[0]);
      return String(firstError);
    }

    return 'Identifiants incorrects ou serveur indisponible.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setLoading(true);
    localStorage.removeItem('access_token');

    try {
      const userData = await login(username.trim(), password);
      setSuccess(true);

      // ⭐ Redirection selon le rôle (logique inchangée)
      setTimeout(() => {
        if (location.state?.from) {
          navigate(location.state.from);
        } else if (userData.is_superuser) {
          navigate('/admin-dashboard');
        } else if (userData.is_staff) {
          navigate('/gestionnaire-dashboard');
        } else if (userData.is_employee || userData.role === 'agent') {
          navigate('/employes/chat');
        } else {
          navigate('/genealogie');
        }
      }, 400);
    } catch (err: any) {
      console.error('[Login] Erreur:', err);
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-dark pt-32 pb-20 flex items-center justify-center px-4">
      <div className="glass-card p-8 rounded-2xl w-full max-w-md border border-white/10">

        <h2 className="text-2xl font-bold text-white text-center mb-2">Connexion</h2>
        <p className="text-center text-gray-400 text-sm mb-6">
          Espace client, agent, gestionnaire ou admin
        </p>

        {/* ⭐ Bannière succès (transition avant redirection) */}
        {success && (
          <div className="bg-green-500/20 text-green-300 p-3 rounded-lg mb-4 text-sm text-center border border-green-500/30 flex items-center justify-center gap-2">
            <CheckCircle size={18} />
            Connexion réussie ! Redirection...
          </div>
        )}

        {/* ⭐ Bannière erreur */}
        {error && (
          <div className="bg-red-500/20 text-red-300 p-3 rounded-lg mb-4 text-sm border border-red-500/30 flex items-start gap-2">
            <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
            <span className="flex-1">{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              className="text-red-400 hover:text-red-300 text-lg leading-none"
              aria-label="Fermer"
            >
              ×
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nom d'utilisateur */}
          <div>
            <label className="text-sm text-gray-400 block mb-1">Nom d'utilisateur</label>
            <div className="relative">
              <User
                className={`absolute left-3 top-3 ${fieldErrors.username ? 'text-red-400' : 'text-gray-500'}`}
                size={20}
              />
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (fieldErrors.username) setFieldErrors({ ...fieldErrors, username: undefined });
                  if (error) setError('');
                }}
                className={`w-full bg-black/50 border rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none transition-colors ${
                  fieldErrors.username
                    ? 'border-red-500 focus:border-red-400'
                    : 'border-white/10 focus:border-brand-yellow'
                }`}
                required
                autoComplete="username"
                disabled={loading || success}
              />
            </div>
            {fieldErrors.username && (
              <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {fieldErrors.username}
              </p>
            )}
          </div>

          {/* Mot de passe */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-sm text-gray-400">Mot de passe</label>
              <Link
                to="/password-reset"
                className="text-xs text-brand-yellow hover:underline"
              >
                Mot de passe oublié ?
              </Link>
            </div>
            <div className="relative">
              <Lock
                className={`absolute left-3 top-3 ${fieldErrors.password ? 'text-red-400' : 'text-gray-500'}`}
                size={20}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
                  if (error) setError('');
                }}
                className={`w-full bg-black/50 border rounded-xl pl-10 pr-12 py-3 text-white focus:outline-none transition-colors ${
                  fieldErrors.password
                    ? 'border-red-500 focus:border-red-400'
                    : 'border-white/10 focus:border-brand-yellow'
                }`}
                required
                autoComplete="current-password"
                disabled={loading || success}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-gray-500 hover:text-gray-300 transition-colors"
                tabIndex={-1}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                <AlertCircle size={12} /> {fieldErrors.password}
              </p>
            )}
          </div>

          {/* Bouton submit */}
          <button
            type="submit"
            disabled={loading || success}
            className="w-full bg-brand-red hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader size={20} className="animate-spin" />
                Connexion en cours...
              </>
            ) : success ? (
              <>
                <CheckCircle size={20} />
                Connecté !
              </>
            ) : (
              'Se connecter'
            )}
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