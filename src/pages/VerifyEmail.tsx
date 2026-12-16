// src/pages/VerifyEmail.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { CheckCircle, XCircle, Loader } from 'lucide-react';

export default function VerifyEmail() {
  const { key } = useParams<{ key: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verify = async () => {
      if (!key) {
        setStatus('error');
        setMessage('Clé de vérification manquante.');
        return;
      }

      try {
        await apiClient.post('/api/auth/registration/verify-email/', { key });
        setStatus('success');
        setTimeout(() => navigate('/login'), 2000);
      } catch (err: any) {
        console.error(err);
        setStatus('error');
        setMessage(
          err.response?.data?.detail ||
          err.response?.data?.non_field_errors?.[0] ||
          'Le lien de vérification est invalide ou a expiré.'
        );
      }
    };

    verify();
  }, [key, navigate]);

  return (
    <div className="min-h-screen bg-brand-dark pt-32 pb-20 flex items-center justify-center px-4">
      <div className="glass-card p-10 rounded-2xl border border-white/10 max-w-md w-full text-center">
        {status === 'loading' && (
          <>
            <Loader className="animate-spin text-brand-yellow mx-auto mb-4" size={48} />
            <h2 className="text-xl font-bold text-white mb-2">Vérification en cours...</h2>
            <p className="text-gray-400 text-sm">Merci de patienter.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle className="text-green-400 mx-auto mb-4" size={48} />
            <h2 className="text-xl font-bold text-white mb-2">Email vérifié !</h2>
            <p className="text-gray-400 text-sm mb-6">
              Votre adresse email a été confirmée. Vous allez être redirigé vers la page de connexion.
            </p>
            <Link to="/login" className="text-brand-yellow hover:underline font-semibold">
              Se connecter maintenant
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="text-red-400 mx-auto mb-4" size={48} />
            <h2 className="text-xl font-bold text-white mb-2">Échec de la vérification</h2>
            <p className="text-gray-400 text-sm mb-6">{message}</p>
            <Link to="/login" className="text-brand-yellow hover:underline font-semibold">
              Retour à la connexion
            </Link>
          </>
        )}
      </div>
    </div>
  );
}