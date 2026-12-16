// src/pages/AdminDashboard.tsx
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Users, Dna, ShoppingBag, DollarSign, LogOut, ArrowLeft,
  Settings, Utensils, Trophy, Lock, BarChart3, ShieldCheck, MessageSquare
} from 'lucide-react';
import { motion } from 'framer-motion';

interface Stats {
  total_users: number;
  total_genealogy: number;
  total_produits: number;
  revenus_genealogy: number;
  derniers_users: any[];
  abonnes: any[];
}

type Tab = 'overview' | 'users' | 'employees' | 'modules' | 'messages';

export default function AdminDashboard() {
  const { logout, user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await apiClient.get('/api/comptes/admin-dashboard/');
        setStats(response.data);
      } catch (err: any) {
        console.error(err);
        if (err.response?.status === 403 || err.response?.status === 401) {
          setError("Accès refusé. Vous devez être connecté en tant qu'administrateur.");
        } else {
          setError("Erreur de connexion au serveur.");
        }
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (loading) return <div className="min-h-screen bg-brand-dark flex items-center justify-center text-white">Chargement du tableau de bord...</div>;
  
  if (error) return (
    <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center text-white px-4">
      <h2 className="text-2xl text-red-400 mb-4 text-center">{error}</h2>
      <button onClick={() => navigate('/')} className="flex items-center gap-2 bg-brand-yellow text-brand-dark px-6 py-3 rounded-lg font-bold hover:bg-yellow-400 transition">
        <ArrowLeft size={20} /> Retour à l'accueil
      </button>
    </div>
  );

  if (!stats) return null;

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Vue d\'ensemble', icon: <BarChart3 size={18} /> },
    { id: 'users', label: 'Utilisateurs', icon: <Users size={18} /> },
    { id: 'employees', label: 'Employés', icon: <ShieldCheck size={18} /> },
    { id: 'modules', label: 'Modules', icon: <Settings size={18} /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-brand-dark pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-black text-white">Tableau de Bord Administrateur</h1>
            <p className="text-gray-400 mt-1">
              Connecté en tant que <span className="text-brand-yellow font-semibold">{user?.username}</span>
              {user?.is_superuser && <span className="ml-2 text-xs bg-brand-red px-2 py-1 rounded-full">Super Admin</span>}
            </p>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 text-red-400 hover:text-red-300 bg-red-500/10 px-4 py-2 rounded-lg transition-colors">
            <LogOut size={18} /> Déconnexion
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-white/10 pb-4">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all text-sm font-semibold ${
                activeTab === tab.id
                  ? 'bg-brand-yellow text-brand-dark'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ====== TAB 1 : OVERVIEW ====== */}
        {activeTab === 'overview' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6 rounded-2xl border border-white/10">
                <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400 inline-block mb-4"><Users size={24} /></div>
                <p className="text-gray-400 text-sm">Utilisateurs Inscrits</p>
                <h3 className="text-4xl font-black text-white mt-1">{stats.total_users}</h3>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6 rounded-2xl border border-white/10">
                <div className="p-3 bg-green-500/20 rounded-xl text-green-400 inline-block mb-4"><Dna size={24} /></div>
                <p className="text-gray-400 text-sm">Abonnés Généalogie</p>
                <h3 className="text-4xl font-black text-white mt-1">{stats.total_genealogy}</h3>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-6 rounded-2xl border border-white/10">
                <div className="p-3 bg-yellow-500/20 rounded-xl text-yellow-400 inline-block mb-4"><ShoppingBag size={24} /></div>
                <p className="text-gray-400 text-sm">Produits (Me_Shop)</p>
                <h3 className="text-4xl font-black text-white mt-1">{stats.total_produits}</h3>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass-card p-6 rounded-2xl border border-white/10">
                <div className="p-3 bg-purple-500/20 rounded-xl text-purple-400 inline-block mb-4"><DollarSign size={24} /></div>
                <p className="text-gray-400 text-sm">Revenus Généalogie</p>
                <h3 className="text-4xl font-black text-white mt-1">{stats.revenus_genealogy} <span className="text-xl">FCFA</span></h3>
              </motion.div>
            </div>

            {/* Abonnés Généalogie */}
            <div className="glass-card rounded-2xl p-6 border border-white/10 mb-8">
              <h2 className="text-xl font-bold text-white mb-4">Abonnés Généalogie (100 FCFA)</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-300">
                  <thead className="text-xs uppercase bg-white/5 text-gray-400">
                    <tr>
                      <th className="px-4 py-3 rounded-tl-lg">Utilisateur</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3 rounded-tr-lg">Date Paiement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.abonnes.length === 0 ? (
                      <tr><td colSpan={3} className="text-center py-4 text-gray-500">Aucun abonné</td></tr>
                    ) : stats.abonnes.map((abonne, i) => (
                      <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className="px-4 py-3 font-medium text-white">{abonne.user__username}</td>
                        <td className="px-4 py-3">{abonne.user__email}</td>
                        <td className="px-4 py-3">{abonne.genealogy_payment_date ? new Date(abonne.genealogy_payment_date).toLocaleDateString('fr-FR') : 'En attente'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ====== TAB 2 : UTILISATEURS ====== */}
        {activeTab === 'users' && (
          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-bold text-white mb-4">Derniers Utilisateurs Inscrits</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="text-xs uppercase bg-white/5 text-gray-400">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg">Utilisateur</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3 rounded-tr-lg">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.derniers_users.length === 0 ? (
                    <tr><td colSpan={3} className="text-center py-4 text-gray-500">Aucun utilisateur</td></tr>
                  ) : stats.derniers_users.map((u, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3 font-medium text-white">{u.username}</td>
                      <td className="px-4 py-3">{u.email}</td>
                      <td className="px-4 py-3">{new Date(u.date_joined).toLocaleDateString('fr-FR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-500 mt-4">
              💡 Pour gérer tous les utilisateurs (suppression, permissions), utilisez l'interface Django admin :{' '}
              <a href="https://api-shop.me-inelect-online.cm/admin/" target="_blank" className="text-brand-yellow hover:underline">
                Ouvrir Django Admin
              </a>
            </p>
          </div>
        )}

        {/* ====== TAB 3 : EMPLOYÉS ====== */}
        {activeTab === 'employees' && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6 border border-white/10">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-brand-yellow/20 rounded-xl text-brand-yellow"><ShieldCheck size={28} /></div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-white mb-2">Gestion du Personnel</h2>
                  <p className="text-gray-400 text-sm mb-4">
                    Les comptes employés ont accès au <strong className="text-white">portail de messagerie interne</strong>.
                    Seuls les comptes ayant le statut <code className="bg-white/10 px-2 py-1 rounded text-brand-yellow">is_staff=True</code> peuvent y accéder.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Link
                      to="/employes/chat"
                      className="flex items-center gap-2 bg-brand-red hover:bg-red-700 text-white px-4 py-2 rounded-lg font-semibold transition-all"
                    >
                      <MessageSquare size={18} /> Ouvrir la messagerie interne
                    </Link>
                    <a
                      href="https://api-shop.me-inelect-online.cm/admin/auth/user/"
                      target="_blank"
                      className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg font-semibold transition-all"
                    >
                      <Users size={18} /> Gérer les comptes employés
                    </a>
                  </div>
                  <p className="text-xs text-gray-500 mt-4">
                    Dans Django Admin, cochez <strong>« Statut personnel » (Staff status)</strong> pour autoriser un compte à accéder au portail.
                  </p>
                </div>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 border border-white/10">
              <h3 className="text-lg font-bold text-white mb-4">🔒 Accès au portail employés</h3>
              <ul className="space-y-2 text-gray-400 text-sm">
                <li>✅ <strong className="text-white">Admin (superuser)</strong> → accès total au portail + dashboard</li>
                <li>✅ <strong className="text-white">Staff (is_staff=True)</strong> → accès au portail employés + dashboard</li>
                <li>❌ <strong className="text-white">Utilisateur normal</strong> → redirigé vers l'accueil</li>
                <li>❌ <strong className="text-white">Visiteur non connecté</strong> → redirigé vers /login</li>
              </ul>
            </div>
          </div>
        )}

        {/* ====== TAB 4 : MODULES ====== */}
        {activeTab === 'modules' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link to="/genealogie" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all group">
              <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400 inline-block mb-4"><Dna size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">🧬 Espace Généalogie</h3>
              <p className="text-gray-400 text-sm mb-4">
                Gestion des abonnés, arbres généalogiques, paiements 100 FCFA.
              </p>
              <span className="text-brand-yellow text-sm font-semibold group-hover:underline">Ouvrir →</span>
            </Link>

            <Link to="/restaurant" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all group">
              <div className="p-3 bg-orange-500/20 rounded-xl text-orange-400 inline-block mb-4"><Utensils size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">🍽️ Me_Restaurant</h3>
              <p className="text-gray-400 text-sm mb-4">
                Gestion du restaurant, menu, commandes clients.
              </p>
              <span className="text-brand-yellow text-sm font-semibold group-hover:underline">Ouvrir →</span>
            </Link>

            <a href="https://paris.me-inelect-online.cm" target="_blank" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all group">
              <div className="p-3 bg-purple-500/20 rounded-xl text-purple-400 inline-block mb-4"><Trophy size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">⚽ Me2/3Legend</h3>
              <p className="text-gray-400 text-sm mb-4">
                Site de paris sportifs — dashboard séparé.
              </p>
              <span className="text-brand-yellow text-sm font-semibold group-hover:underline">Ouvrir →</span>
            </a>

            <a href="https://shop.me-inelect-online.cm" target="_blank" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all group">
              <div className="p-3 bg-brand-red/20 rounded-xl text-brand-red inline-block mb-4"><ShoppingBag size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">🛒 Me_Shop</h3>
              <p className="text-gray-400 text-sm mb-4">
                Boutique en ligne — gestion produits, commandes, paiements.
              </p>
              <span className="text-brand-yellow text-sm font-semibold group-hover:underline">Ouvrir →</span>
            </a>

            <a href="https://api-shop.me-inelect-online.cm/admin/" target="_blank" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all group">
              <div className="p-3 bg-white/10 rounded-xl text-white inline-block mb-4"><Settings size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">⚙️ Django Admin</h3>
              <p className="text-gray-400 text-sm mb-4">
                Interface complète de gestion backend.
              </p>
              <span className="text-brand-yellow text-sm font-semibold group-hover:underline">Ouvrir →</span>
            </a>

            <Link to="/employes/chat" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all group">
              <div className="p-3 bg-green-500/20 rounded-xl text-green-400 inline-block mb-4"><Lock size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">💬 Messagerie Interne</h3>
              <p className="text-gray-400 text-sm mb-4">
                Chat instantané réservé aux employés.
              </p>
              <span className="text-brand-yellow text-sm font-semibold group-hover:underline">Ouvrir →</span>
            </Link>
          </div>
        )}

        {/* ====== TAB 5 : MESSAGES ====== */}
        {activeTab === 'messages' && (
          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-bold text-white mb-4">Messages de contact</h2>
            <p className="text-gray-400 text-sm mb-4">
              Consultez les messages envoyés via le formulaire de contact du site.
            </p>
            <div className="bg-black/30 p-4 rounded-lg text-gray-400 text-sm">
              ⚠️ Aucun message pour le moment.
              <br />
              <span className="text-xs text-gray-500 mt-2 block">
                Pour recevoir les messages de contact, créez un modèle <code className="text-brand-yellow">ContactMessage</code> dans l'app <code>comptes</code> et exposez-les via une API.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}