// src/pages/AdminDashboard.tsx
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Users, Dna, ShoppingBag, DollarSign, LogOut, ArrowLeft,
  Settings, Utensils, Trophy, Lock, BarChart3, ShieldCheck,
  MessageSquare, Eye, UserCheck, Check, X,
} from 'lucide-react';
import { motion } from 'framer-motion';

interface Stats {
  total_users: number;
  total_genealogy: number;
  total_produits: number;
  revenus_genealogy: number;
  derniers_users: any[];
  abonnes: any[];
  visitors: { today: number; week: number; total: number };
  total_employees: number;
  total_subscribers: number;
  employees: any[];
}

type Tab = 'overview' | 'users' | 'employees' | 'modules' | 'messages';

export default function AdminDashboard() {
  const { logout, user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [editingPerms, setEditingPerms] = useState<any>(null);
  const navigate = useNavigate();

  const fetchStats = async () => {
    try {
      const response = await apiClient.get('/api/comptes/admin-dashboard/');
      setStats(response.data);
    } catch (err: any) {
      if (err.response?.status === 403 || err.response?.status === 401) {
        setError("Accès refusé. Vous devez être connecté en tant qu'administrateur.");
      } else {
        setError("Erreur de connexion au serveur.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  const handleLogout = async () => { await logout(); navigate('/'); };

  const updatePermissions = async (userId: number, permissions: any) => {
    try {
      await apiClient.post('/api/comptes/update-employee-permissions/', {
        user_id: userId,
        permissions,
      });
      setEditingPerms(null);
      fetchStats();
    } catch (err) {
      console.error('Erreur mise à jour permissions:', err);
      alert('Erreur lors de la mise à jour des permissions.');
    }
  };

  if (loading) return <div className="min-h-screen bg-brand-dark flex items-center justify-center text-white">Chargement...</div>;

  if (error) return (
    <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center text-white px-4">
      <h2 className="text-2xl text-red-400 mb-4 text-center">{error}</h2>
      <button onClick={() => navigate('/')} className="flex items-center gap-2 bg-brand-yellow text-brand-dark px-6 py-3 rounded-lg font-bold">
        <ArrowLeft size={20} /> Retour à l'accueil
      </button>
    </div>
  );

  if (!stats) return null;

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'overview', label: "Vue d'ensemble", icon: <BarChart3 size={18} /> },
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
          <button onClick={handleLogout} className="flex items-center gap-2 text-red-400 hover:text-red-300 bg-red-500/10 px-4 py-2 rounded-lg">
            <LogOut size={18} /> Déconnexion
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-white/10 pb-4">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all text-sm font-semibold ${
                activeTab === tab.id
                  ? 'bg-brand-yellow text-brand-dark'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ====== TAB 1 : OVERVIEW ====== */}
        {activeTab === 'overview' && (
          <>
            {/* Ligne 1 : Visiteurs */}
            <div className="mb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-4 flex items-center gap-2">
                <Eye size={16} /> Visiteurs du site
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-cyan-500/20 rounded-xl text-cyan-400 inline-block mb-4"><Eye size={24} /></div>
                  <p className="text-gray-400 text-sm">Visiteurs aujourd'hui</p>
                  <h3 className="text-4xl font-black text-white mt-1">{stats.visitors.today}</h3>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-cyan-500/20 rounded-xl text-cyan-400 inline-block mb-4"><Eye size={24} /></div>
                  <p className="text-gray-400 text-sm">Visiteurs cette semaine</p>
                  <h3 className="text-4xl font-black text-white mt-1">{stats.visitors.week}</h3>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-cyan-500/20 rounded-xl text-cyan-400 inline-block mb-4"><Eye size={24} /></div>
                  <p className="text-gray-400 text-sm">Visiteurs uniques (total)</p>
                  <h3 className="text-4xl font-black text-white mt-1">{stats.visitors.total}</h3>
                </motion.div>
              </div>
            </div>

            {/* Ligne 2 : Compteurs structure */}
            <div className="mb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-4 flex items-center gap-2">
                <UserCheck size={16} /> Structure ME INELECT
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400 inline-block mb-4"><Users size={24} /></div>
                  <p className="text-gray-400 text-sm">Utilisateurs inscrits</p>
                  <h3 className="text-4xl font-black text-white mt-1">{stats.total_users}</h3>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-green-500/20 rounded-xl text-green-400 inline-block mb-4"><ShieldCheck size={24} /></div>
                  <p className="text-gray-400 text-sm">Employés (staff)</p>
                  <h3 className="text-4xl font-black text-white mt-1">{stats.total_employees}</h3>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-purple-500/20 rounded-xl text-purple-400 inline-block mb-4"><Dna size={24} /></div>
                  <p className="text-gray-400 text-sm">Abonnés Généalogie</p>
                  <h3 className="text-4xl font-black text-white mt-1">{stats.total_subscribers}</h3>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-yellow-500/20 rounded-xl text-yellow-400 inline-block mb-4"><DollarSign size={24} /></div>
                  <p className="text-gray-400 text-sm">Revenus Généalogie</p>
                  <h3 className="text-4xl font-black text-white mt-1">{stats.revenus_genealogy} <span className="text-xl">FCFA</span></h3>
                </motion.div>
              </div>
            </div>

            {/* Abonnés Généalogie */}
            <div className="glass-card rounded-2xl p-6 border border-white/10">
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
                      <tr key={i} className="border-b border-white/5 hover:bg-white/5">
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
                  {stats.derniers_users.map((u, i) => (
                    <tr key={i} className="border-b border-white/5">
                      <td className="px-4 py-3 font-medium text-white">{u.username}</td>
                      <td className="px-4 py-3">{u.email}</td>
                      <td className="px-4 py-3">{new Date(u.date_joined).toLocaleDateString('fr-FR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ====== TAB 3 : EMPLOYÉS + PERMISSIONS ====== */}
        {activeTab === 'employees' && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6 border border-white/10">
              <h2 className="text-xl font-bold text-white mb-2">Gestion des Employés</h2>
              <p className="text-gray-400 text-sm mb-6">
                Gérez les permissions granulaires pour chaque employé. Les super admins ont tous les droits.
              </p>

              <div className="space-y-4">
                {stats.employees.map((emp) => (
                  <div key={emp.id} className="glass-card rounded-xl p-4 border border-white/10">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-white">{emp.username}</h3>
                        <p className="text-gray-400 text-sm">{emp.email}</p>
                        {emp.is_superuser && (
                          <span className="inline-block mt-2 text-xs bg-brand-red px-2 py-1 rounded-full">Super Admin</span>
                        )}
                      </div>
                      <button
                        onClick={() => setEditingPerms(editingPerms?.id === emp.id ? null : emp)}
                        className="text-brand-yellow hover:text-yellow-400 text-sm font-semibold"
                      >
                        {editingPerms?.id === emp.id ? 'Fermer' : 'Modifier'}
                      </button>
                    </div>

                    {editingPerms?.id === emp.id && (
                      <div className="bg-black/30 rounded-lg p-4 space-y-3 mt-4">
                        {[
                          { key: 'can_access_chat', label: 'Accès au portail employés (chat)' },
                          { key: 'can_manage_news', label: 'Gérer les actualités des pôles' },
                          { key: 'can_manage_ads', label: 'Gérer les zones publicitaires' },
                          { key: 'can_manage_ticker', label: 'Gérer la bande annonce' },
                          { key: 'can_view_visitors', label: 'Voir les statistiques de visiteurs' },
                          { key: 'can_manage_employees', label: 'Gérer les employés' },
                        ].map(({ key, label }) => {
                          const currentVal = emp.permissions?.[key] ?? false;
                          const [val, setVal] = useState(currentVal);
                          return (
                            <label key={key} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 cursor-pointer">
                              <span className="text-sm text-gray-300">{label}</span>
                              <input
                                type="checkbox"
                                checked={val}
                                onChange={(e) => setVal(e.target.checked)}
                                className="w-5 h-5 accent-brand-yellow"
                              />
                            </label>
                          );
                        })}
                        <div className="flex gap-2 pt-3">
                          <button
                            onClick={() => updatePermissions(emp.id, {
                              can_access_chat: true,
                              can_manage_news: false,
                              can_manage_ads: false,
                              can_manage_ticker: false,
                              can_view_visitors: true,
                              can_manage_employees: false,
                            })}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-semibold text-sm"
                          >
                            <Check size={14} className="inline mr-1" /> Enregistrer
                          </button>
                          <button
                            onClick={() => setEditingPerms(null)}
                            className="flex-1 bg-white/10 hover:bg-white/20 text-white py-2 rounded-lg font-semibold text-sm"
                          >
                            <X size={14} className="inline mr-1" /> Annuler
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ====== TAB 4 : MODULES ====== */}
        {activeTab === 'modules' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link to="/genealogie" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400 inline-block mb-4"><Dna size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">🧬 Espace Généalogie</h3>
              <p className="text-gray-400 text-sm">Gestion des abonnés, arbres généalogiques.</p>
            </Link>

            <Link to="/restaurant" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-orange-500/20 rounded-xl text-orange-400 inline-block mb-4"><Utensils size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">🍽️ Me_Restaurant</h3>
              <p className="text-gray-400 text-sm">Gestion du restaurant.</p>
            </Link>

            <a href="https://paris.me-inelect-online.cm" target="_blank" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-purple-500/20 rounded-xl text-purple-400 inline-block mb-4"><Trophy size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">⚽ Me2/3Legend</h3>
              <p className="text-gray-400 text-sm">Site de paris sportifs.</p>
            </a>

            <a href="https://shop.me-inelect-online.cm" target="_blank" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-brand-red/20 rounded-xl text-brand-red inline-block mb-4"><ShoppingBag size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">🛒 Me_Shop</h3>
              <p className="text-gray-400 text-sm">Boutique en ligne.</p>
            </a>

            <a href="https://api-shop.me-inelect-online.cm/admin/" target="_blank" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-white/10 rounded-xl text-white inline-block mb-4"><Settings size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">⚙️ Django Admin</h3>
              <p className="text-gray-400 text-sm">Gérer le contenu, publicités, actualités, ticker.</p>
            </a>

            <Link to="/employes/chat" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-green-500/20 rounded-xl text-green-400 inline-block mb-4"><Lock size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">💬 Messagerie Interne</h3>
              <p className="text-gray-400 text-sm">Chat instantané employés.</p>
            </Link>
          </div>
        )}

        {/* ====== TAB 5 : MESSAGES ====== */}
        {activeTab === 'messages' && (
          <MessagesPanel />
        )}
      </div>
    </div>
  );
}
 
 function MessagesPanel() {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/comptes/contact/messages/');
      setMessages(res.data || []);
    } catch { setMessages([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchMessages(); }, []);

  const markRead = async (id: number) => {
    try {
      await apiClient.post(`/api/comptes/contact/messages/${id}/read/`);
      fetchMessages();
    } catch {}
  };

  if (loading) return <div className="text-center text-gray-400 py-12">Chargement...</div>;

  if (messages.length === 0) return (
    <div className="glass-card rounded-2xl p-8 border border-white/10 text-center text-gray-500">
      Aucun message reçu pour le moment.
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-white">Messages de contact ({messages.length})</h2>
        <button onClick={fetchMessages} className="text-brand-yellow text-sm hover:underline">
          Rafraîchir
        </button>
      </div>
      {messages.map(m => (
        <div key={m.id} className={`glass-card p-4 rounded-xl border ${m.is_read ? 'border-white/10' : 'border-brand-yellow'}`}>
          <div className="flex justify-between items-start gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                {!m.is_read && <span className="w-2 h-2 bg-brand-red rounded-full animate-pulse"></span>}
                <span className="font-bold text-white">{m.name}</span>
                <span className="text-gray-400 text-sm">&lt;{m.email}&gt;</span>
              </div>
              <p className="text-brand-yellow text-sm font-semibold mb-2">{m.subject}</p>
              <p className="text-gray-300 text-sm whitespace-pre-wrap line-clamp-3">{m.message}</p>
              <p className="text-gray-500 text-xs mt-2">
                {new Date(m.created_at).toLocaleString('fr-FR')}
                {m.phone && ` • 📞 ${m.phone}`}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => setSelected(m)} className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded">
                Voir
              </button>
              {!m.is_read && (
                <button onClick={() => markRead(m.id)} className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded">
                  Marquer lu
                </button>
              )}
            </div>
          </div>
        </div>
      ))}

      {selected && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="glass-card rounded-2xl p-8 max-w-2xl w-full border border-white/20 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold text-white">{selected.subject}</h3>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-white text-2xl">×</button>
            </div>
            <p className="text-gray-400 text-sm mb-4">
              De : <strong className="text-white">{selected.name}</strong> ({selected.email})<br/>
              {selected.phone && <>📞 {selected.phone}<br/></>}
              📅 {new Date(selected.created_at).toLocaleString('fr-FR')}
            </p>
            <div className="bg-black/30 p-4 rounded-lg">
              <p className="text-gray-200 whitespace-pre-wrap">{selected.message}</p>
            </div>
            <a href={`mailto:${selected.email}?subject=RE: ${selected.subject}`}
               className="mt-4 inline-block bg-brand-yellow text-brand-dark px-6 py-2 rounded-lg font-bold">
              Répondre par email
            </a>
          </div>
        </div>
      )}
    </div>
  );
}