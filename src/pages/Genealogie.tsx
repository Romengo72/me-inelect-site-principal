// src/pages/Genealogie.tsx
// ⭐ v3 : dispatch paywall OU arbre selon /api/genealogy/access/
import { useEffect, useState, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Dna, Lock, Unlock, CreditCard, CheckCircle, LogIn } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

const GenealogyTreeView = lazy(
  () => import('../components/genealogy/GenealogyTreeView'),
);

function LoadingPage() {
  return (
    <div className="min-h-screen bg-brand-dark flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function Genealogie() {
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      setHasAccess(false);
      return;
    }
    setLoading(true);
    apiClient
      .get('/api/genealogy/access/')
      .then(res => setHasAccess(!!res.data?.has_access))
      .catch(() => setHasAccess(false))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  if (authLoading || loading) return <LoadingPage />;

  if (hasAccess) {
    return (
      <Suspense fallback={<LoadingPage />}>
        <GenealogyTreeView />
      </Suspense>
    );
  }

  return <PaywallView />;
}

function PaywallView() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePayment = async () => {
    setError(null);
    if (!user) {
      navigate('/login', { state: { from: '/genealogie' } });
      return;
    }
    setLoading(true);
    try {
      const response = await apiClient.post('/api/payments/init-genealogy/');
      if (response.data.payment_url) {
        window.location.href = response.data.payment_url;
      }
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Erreur lors de l'initialisation du paiement.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-dark pt-32 pb-20 px-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-600 rounded-full mix-blend-screen filter blur-[150px] opacity-20 pointer-events-none" />

      <div className="max-w-3xl mx-auto relative z-10 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
          <div className="inline-block p-4 rounded-full bg-blue-500/10 mb-6 text-blue-400">
            <Dna size={48} />
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-6 text-white">
            Découvrez vos <span className="text-blue-400">Origines</span>
          </h1>
          <p className="text-xl text-gray-300 mb-12 max-w-2xl mx-auto">
            ME INELECT met à votre disposition un service exclusif de généalogie.
            Grâce à nos outils avancés et à la biométrie, retracez l'histoire de
            votre famille et construisez votre arbre généalogique.
          </p>

          <div className="glass-card p-10 rounded-3xl border border-white/10 max-w-lg mx-auto text-left">
            <h2 className="text-2xl font-bold mb-6 text-center text-white">
              Accès Exclusif
            </h2>

            <ul className="space-y-4 mb-8">
              <li className="flex items-center gap-3 text-gray-300">
                <Lock size={20} className="text-brand-yellow" /> Création de compte sécurisée
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <Dna size={20} className="text-brand-yellow" /> Arbre généalogique interactif
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <Unlock size={20} className="text-brand-yellow" /> Biométrie (Reconnaissance faciale)
              </li>
              <li className="flex items-center gap-3 text-gray-300">
                <CheckCircle size={20} className="text-brand-yellow" /> Accès à vie après paiement
              </li>
            </ul>

            <div className="bg-black/30 p-4 rounded-xl text-center mb-8">
              <span className="text-gray-400 text-sm block mb-1">
                Frais d'accès unique
              </span>
              <span className="text-4xl font-black text-white">
                100 <span className="text-xl text-brand-yellow">FCFA</span>
              </span>
            </div>

            {error && (
              <div className="bg-red-500/20 text-red-300 p-3 rounded-lg mb-6 text-sm text-center border border-red-500/30">
                {error}
              </div>
            )}

            {user ? (
              <button
                onClick={handlePayment}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all disabled:opacity-50"
              >
                {loading ? (
                  'Initialisation...'
                ) : (
                  <>
                    <CreditCard size={20} /> Payer et Accéder
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={() =>
                  navigate('/login', { state: { from: '/genealogie' } })
                }
                className="w-full flex items-center justify-center gap-2 bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold py-4 rounded-xl transition-all"
              >
                <LogIn size={20} /> Se connecter pour payer
              </button>
            )}

            <p className="text-center text-xs text-gray-500 mt-4">
              {user
                ? 'Paiement sécurisé par CinetPay (Mobile Money accepté)'
                : 'Vous devez avoir un compte pour effectuer le paiement'}
            </p>

            {!user && (
              <p className="text-center text-xs text-gray-400 mt-3">
                Pas encore de compte ?{' '}
                <a
                  href="/register"
                  className="text-brand-yellow hover:underline font-semibold"
                >
                  Créez-en un gratuitement
                </a>
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}