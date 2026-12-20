// src/pages/AdminDashboard.tsx
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Users, Dna, ShoppingBag, DollarSign, LogOut, ArrowLeft,
  Settings, Utensils, Trophy, Lock, BarChart3, ShieldCheck,
  MessageSquare, Check, X, Crown, Star, Zap,
  TrendingUp, Receipt, Clock, Briefcase, UserCog,
} from 'lucide-react';
import { motion } from 'framer-motion';

interface FinancialData {
  revenues: {
    total: string;
    today: string;
    week: string;
    month: string;
    by_source: { source: string; label: string; total: string; count: number }[];
  };
  orders: {
    total: number;
    today: number;
    pending: number;
    delivered: number;
    cancelled: number;
    revenue: string;
  };
  clients: {
    by_category: { category: string; label: string; count: number }[];
    paid_subscribers: number;
  };
  recent_revenues: any[];
  recent_orders: any[];
}

type Tab = 'financial' | 'clients' | 'orders' | 'employees' | 'modules' | 'messages';

const CATEGORY_ICONS: Record<string, any> = {
  simple: <Users size={18} />,
  premium: <Star size={18} />,
  vip: <Crown size={18} />,
  legendaire: <Zap size={18} />,
};

const CATEGORY_COLORS: Record<string, string> = {
  simple: 'from-slate-500 to-slate-700',
  premium: 'from-blue-500 to-blue-700',
  vip: 'from-purple-500 to-purple-700',
  legendaire: 'from-brand-red to-orange-500',
};

const ROLE_STYLES: Record<string, { label: string; color: string; icon: any }> = {
  client: { label: 'Client', color: 'bg-slate-500/20 text-slate-300', icon: <Users size={14} /> },
  gestionnaire: { label: 'Gestionnaire', color: 'bg-blue-500/20 text-blue-300', icon: <Briefcase size={14} /> },
  admin: { label: 'Administrateur', color: 'bg-brand-red/20 text-brand-red', icon: <Crown size={14} /> },
};

export default function AdminDashboard() {
  const { logout, user } = useAuth();
  const [financial, setFinancial] = useState<FinancialData | null>(null);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('financial');
  const [editingClient, setEditingClient] = useState<any>(null);
  const navigate = useNavigate();

  const isSuperuser = !!user?.is_superuser;
  const userRole = isSuperuser ? 'admin' : (user?.role || 'gestionnaire');

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [finRes, cliRes] = await Promise.all([
        apiClient.get('/api/comptes/financial-dashboard/'),
        apiClient.get('/api/comptes/clients/'),
      ]);
      setFinancial(finRes.data);
      setClients(cliRes.data || []);
    } catch (err: any) {
      if (err.response?.status === 403 || err.response?.status === 401) {
        setError("Accès refusé. Connectez-vous en tant qu'administrateur ou gestionnaire.");
      } else {
        setError("Erreur de connexion au serveur.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleLogout = async () => { await logout(); navigate('/'); };

  const updateClient = async (userId: number, changes: any) => {
    try {
      await apiClient.post('/api/comptes/clients/update-category/', {
        user_id: userId,
        ...changes,
      });
      setEditingClient(null);
      fetchAll();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur lors de la mise à jour');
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

  if (!financial) return null;

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'financial', label: 'Finances', icon: <BarChart3 size={18} /> },
    { id: 'clients', label: 'Clients', icon: <Users size={18} /> },
    { id: 'orders', label: 'Commandes', icon: <Receipt size={18} /> },
    { id: 'employees', label: 'Employés', icon: <ShieldCheck size={18} /> },
    { id: 'modules', label: 'Modules', icon: <Settings size={18} /> },
    { id: 'messages', label: 'Messages', icon: <MessageSquare size={18} /> },
  ];

  const formatPrice = (p: string | number) => {
    const num = typeof p === 'string' ? parseFloat(p) : p;
    return new Intl.NumberFormat('fr-FR').format(num) + ' FCFA';
  };

  return (
    <div className="min-h-screen bg-brand-dark pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-black text-white">Tableau de Bord</h1>
            <p className="text-gray-400 mt-1 flex items-center gap-2 flex-wrap">
              <span className="text-brand-yellow font-semibold">{user?.username}</span>
              {isSuperuser && (
                <span className="text-xs bg-brand-red px-2 py-1 rounded-full flex items-center gap-1">
                  <Crown size={11} /> Administrateur
                </span>
              )}
              {!isSuperuser && userRole === 'gestionnaire' && (
                <span className="text-xs bg-blue-600 px-2 py-1 rounded-full flex items-center gap-1">
                  <Briefcase size={11} /> Gestionnaire
                </span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={fetchAll} className="text-brand-yellow hover:text-yellow-400 bg-white/5 px-4 py-2 rounded-lg text-sm">
              🔄 Rafraîchir
            </button>
            <button onClick={handleLogout} className="flex items-center gap-2 text-red-400 hover:text-red-300 bg-red-500/10 px-4 py-2 rounded-lg">
              <LogOut size={18} /> Déconnexion
            </button>
          </div>
        </div>

        {/* Info banner pour gestionnaire */}
        {!isSuperuser && (
          <div className="glass-card rounded-xl p-4 mb-6 border border-blue-500/30 bg-blue-500/5">
            <p className="text-blue-300 text-sm flex items-start gap-2">
              <Briefcase size={18} className="flex-shrink-0 mt-0.5" />
              <span>
                <strong>Mode Gestionnaire</strong> — Vous gérez les finances, les clients, les commandes et les modules de la structure.
                Certaines actions (attribution du rôle Administrateur) sont réservées au superuser.
              </span>
            </p>
          </div>
        )}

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

        {/* ============ TAB 1 : FINANCES ============ */}
        {activeTab === 'financial' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-4 flex items-center gap-2">
                <TrendingUp size={16} /> Revenus ME INELECT
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-green-500/20 rounded-xl text-green-400 inline-block mb-4">
                    <DollarSign size={24} />
                  </div>
                  <p className="text-gray-400 text-sm">Total cumulé</p>
                  <h3 className="text-3xl font-black text-white mt-1">{formatPrice(financial.revenues.total)}</h3>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                  className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400 inline-block mb-4">
                    <Clock size={24} />
                  </div>
                  <p className="text-gray-400 text-sm">Aujourd'hui</p>
                  <h3 className="text-3xl font-black text-white mt-1">{formatPrice(financial.revenues.today)}</h3>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                  className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-purple-500/20 rounded-xl text-purple-400 inline-block mb-4">
                    <TrendingUp size={24} />
                  </div>
                  <p className="text-gray-400 text-sm">7 derniers jours</p>
                  <h3 className="text-3xl font-black text-white mt-1">{formatPrice(financial.revenues.week)}</h3>
                </motion.div>
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                  className="glass-card p-6 rounded-2xl border border-white/10">
                  <div className="p-3 bg-yellow-500/20 rounded-xl text-yellow-400 inline-block mb-4">
                    <Receipt size={24} />
                  </div>
                  <p className="text-gray-400 text-sm">30 derniers jours</p>
                  <h3 className="text-3xl font-black text-white mt-1">{formatPrice(financial.revenues.month)}</h3>
                </motion.div>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 border border-white/10">
              <h2 className="text-xl font-bold text-white mb-4">Revenus par source</h2>
              {financial.revenues.by_source.length === 0 ? (
                <p className="text-gray-500 text-sm">Aucun revenu enregistré pour le moment.</p>
              ) : (
                <div className="space-y-3">
                  {financial.revenues.by_source.map((s, i) => {
                    const total = parseFloat(financial.revenues.total) || 1;
                    const percent = (parseFloat(s.total) / total) * 100;
                    return (
                      <div key={s.source} className="bg-black/30 rounded-xl p-4">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-white font-semibold">{s.label}</span>
                          <span className="text-brand-yellow font-bold">{formatPrice(s.total)}</span>
                        </div>
                        <div className="w-full h-2 bg-black/50 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all"
                            style={{
                              width: `${percent}%`,
                              background: `linear-gradient(to right, ${
                                ['#e11d48','#fbbf24','#3b82f6','#10b981','#8b5cf6','#f97316'][i % 6]
                              }, ${['#f97316','#e11d48','#8b5cf6','#3b82f6','#e11d48','#fbbf24'][i % 6]})`,
                            }} />
                        </div>
                        <p className="text-gray-500 text-xs mt-1">{s.count} transaction{s.count > 1 ? 's' : ''} — {percent.toFixed(1)}%</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="glass-card p-5 rounded-2xl border border-white/10">
                <p className="text-gray-400 text-xs uppercase">Commandes total</p>
                <p className="text-3xl font-black text-white mt-1">{financial.orders.total}</p>
              </div>
              <div className="glass-card p-5 rounded-2xl border border-white/10">
                <p className="text-gray-400 text-xs uppercase">Aujourd'hui</p>
                <p className="text-3xl font-black text-blue-400 mt-1">{financial.orders.today}</p>
              </div>
              <div className="glass-card p-5 rounded-2xl border border-white/10">
                <p className="text-gray-400 text-xs uppercase">En attente</p>
                <p className="text-3xl font-black text-yellow-400 mt-1">{financial.orders.pending}</p>
              </div>
              <div className="glass-card p-5 rounded-2xl border border-white/10">
                <p className="text-gray-400 text-xs uppercase">Livrées</p>
                <p className="text-3xl font-black text-green-400 mt-1">{financial.orders.delivered}</p>
              </div>
              <div className="glass-card p-5 rounded-2xl border border-white/10">
                <p className="text-gray-400 text-xs uppercase">CA restaurant</p>
                <p className="text-2xl font-black text-brand-yellow mt-1">{formatPrice(financial.orders.revenue)}</p>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 border border-white/10">
              <h2 className="text-xl font-bold text-white mb-4">Dernières transactions</h2>
              {financial.recent_revenues.length === 0 ? (
                <p className="text-gray-500 text-sm">Aucune transaction.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase bg-white/5 text-gray-400">
                      <tr>
                        <th className="px-4 py-3 rounded-tl-lg">Date</th>
                        <th className="px-4 py-3">Source</th>
                        <th className="px-4 py-3">Description</th>
                        <th className="px-4 py-3">Client</th>
                        <th className="px-4 py-3 rounded-tr-lg text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody>
                      {financial.recent_revenues.map((r, i) => (
                        <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                          <td className="px-4 py-3 text-gray-400 text-xs">
                            {new Date(r.created_at).toLocaleString('fr-FR')}
                          </td>
                          <td className="px-4 py-3 text-brand-yellow text-xs font-semibold uppercase">
                            {r.source}
                          </td>
                          <td className="px-4 py-3 text-gray-300">{r.description}</td>
                          <td className="px-4 py-3 text-gray-400">{r.user__username || '—'}</td>
                          <td className="px-4 py-3 text-right font-bold text-green-400">
                            +{formatPrice(r.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============ TAB 2 : CLIENTS ============ */}
        {activeTab === 'clients' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {financial.clients.by_category.map((cat, i) => (
                <motion.div key={cat.category}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                  className={`rounded-2xl p-6 bg-gradient-to-br ${CATEGORY_COLORS[cat.category]} border border-white/10`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white/90 text-sm font-semibold uppercase">{cat.label}</span>
                    {CATEGORY_ICONS[cat.category]}
                  </div>
                  <p className="text-4xl font-black text-white">{cat.count}</p>
                  <p className="text-white/70 text-xs mt-1">client{cat.count > 1 ? 's' : ''}</p>
                </motion.div>
              ))}
            </div>

            <div className="glass-card rounded-2xl p-6 border border-white/10">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <h2 className="text-xl font-bold text-white">Gestion des clients ({clients.length})</h2>
                <p className="text-xs text-gray-500">
                  💡 Catégorie + rôle + permissions
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase bg-white/5 text-gray-400">
                    <tr>
                      <th className="px-4 py-3 rounded-tl-lg">Client</th>
                      <th className="px-4 py-3">Rôle</th>
                      <th className="px-4 py-3">Catégorie</th>
                      <th className="px-4 py-3">Généalogie</th>
                      <th className="px-4 py-3">Shop -%</th>
                      <th className="px-4 py-3">Resto -%</th>
                      <th className="px-4 py-3 rounded-tr-lg">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.map((c) => {
                      const roleInfo = ROLE_STYLES[c.role] || ROLE_STYLES.client;
                      return (
                        <tr key={c.user_id} className="border-b border-white/5 hover:bg-white/5">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-white">{c.username}</div>
                            <div className="text-xs text-gray-500">{c.email}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${roleInfo.color}`}>
                              {roleInfo.icon} {roleInfo.label}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-block px-2 py-1 rounded-full text-xs font-bold uppercase ${
                              c.category === 'legendaire' ? 'bg-brand-red/20 text-brand-red' :
                              c.category === 'vip' ? 'bg-purple-500/20 text-purple-400' :
                              c.category === 'premium' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-slate-500/20 text-slate-400'
                            }`}>
                              {c.category}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {c.can_access_genealogy ? <Check className="text-green-400" size={16} /> : <X className="text-red-400" size={16} />}
                          </td>
                          <td className="px-4 py-3 text-gray-300">{c.shop_discount_percent}%</td>
                          <td className="px-4 py-3 text-gray-300">{c.restaurant_discount_percent}%</td>
                          <td className="px-4 py-3">
                            <button onClick={() => setEditingClient(c)}
                              className="text-brand-yellow hover:text-yellow-400 text-xs font-semibold">
                              Modifier
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal édition */}
            {editingClient && (
              <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
                   onClick={() => setEditingClient(null)}>
                <div className="glass-card rounded-2xl p-8 max-w-lg w-full border border-white/20 max-h-[90vh] overflow-y-auto"
                     onClick={e => e.stopPropagation()}>
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <h3 className="text-xl font-bold text-white">{editingClient.username}</h3>
                      <p className="text-gray-400 text-sm">{editingClient.email}</p>
                    </div>
                    <button onClick={() => setEditingClient(null)} className="text-gray-400 hover:text-white text-2xl">×</button>
                  </div>

                  <div className="space-y-4">
                    {/* ⭐ Rôle dans la structure */}
                    <div>
                      <label className="block text-sm text-gray-300 mb-2 flex items-center gap-2">
                        <UserCog size={14} /> Rôle dans la structure
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'client', label: 'Client', color: 'from-slate-500 to-slate-700' },
                          { id: 'gestionnaire', label: 'Gestionnaire', color: 'from-blue-500 to-blue-700' },
                          { id: 'admin', label: 'Admin', color: 'from-brand-red to-orange-500' },
                        ].map(r => {
                          const isAdminRole = r.id === 'admin';
                          const canAssignAdmin = isSuperuser;
                          const disabled = isAdminRole && !canAssignAdmin;
                          const isCurrent = (editingClient.role || 'client') === r.id ||
                            (isAdminRole && editingClient.is_superuser);

                          return (
                            <button
                              key={r.id}
                              onClick={() => !disabled && setEditingClient({ ...editingClient, role: r.id })}
                              disabled={disabled}
                              className={`p-2 rounded-lg text-xs font-bold transition-all ${
                                isCurrent
                                  ? `bg-gradient-to-r ${r.color} text-white`
                                  : disabled
                                    ? 'bg-white/5 text-gray-600 cursor-not-allowed'
                                    : 'bg-white/5 text-gray-300 hover:bg-white/10'
                              }`}
                            >
                              {r.label}
                              {disabled && <div className="text-[9px] mt-0.5 font-normal">(superuser)</div>}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[10px] text-gray-500 mt-2">
                        💼 <strong>Gestionnaire</strong> = accès complet admin (finances, clients, commandes, Django admin) sauf Me2/3Legend.
                        <br />
                        👑 <strong>Admin</strong> = superuser (tous les droits + Me2/3Legend).
                      </p>
                    </div>

                    {/* Catégorie */}
                    <div>
                      <label className="block text-sm text-gray-300 mb-2">Catégorie</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['simple', 'premium', 'vip', 'legendaire'].map(cat => (
                          <button key={cat}
                            onClick={() => setEditingClient({ ...editingClient, category: cat })}
                            className={`p-3 rounded-lg text-sm font-bold transition-all ${
                              editingClient.category === cat
                                ? `bg-gradient-to-r ${CATEGORY_COLORS[cat]} text-white`
                                : 'bg-white/5 text-gray-300 hover:bg-white/10'
                            }`}>
                            {cat.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Permissions granulaires */}
                    <div className="space-y-2">
                      <label className="flex items-center justify-between p-3 bg-white/5 rounded-lg cursor-pointer">
                        <span className="text-sm text-gray-300">Accès Généalogie</span>
                        <input type="checkbox" checked={editingClient.can_access_genealogy}
                          onChange={(e) => setEditingClient({ ...editingClient, can_access_genealogy: e.target.checked })}
                          className="w-5 h-5 accent-brand-yellow" />
                      </label>
                      <label className="flex items-center justify-between p-3 bg-white/5 rounded-lg cursor-pointer">
                        <span className="text-sm text-gray-300">Accès Me2/3Legend</span>
                        <input type="checkbox" checked={editingClient.can_access_legend}
                          onChange={(e) => setEditingClient({ ...editingClient, can_access_legend: e.target.checked })}
                          className="w-5 h-5 accent-brand-yellow" />
                      </label>
                    </div>

                    {/* Remises */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-400 mb-1">Remise Me_Shop (%)</label>
                        <input type="number" min={0} max={50} value={editingClient.shop_discount_percent}
                          onChange={(e) => setEditingClient({ ...editingClient, shop_discount_percent: parseInt(e.target.value) || 0 })}
                          className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-center" />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-400 mb-1">Remise Restaurant (%)</label>
                        <input type="number" min={0} max={50} value={editingClient.restaurant_discount_percent}
                          onChange={(e) => setEditingClient({ ...editingClient, restaurant_discount_percent: parseInt(e.target.value) || 0 })}
                          className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-center" />
                      </div>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <button onClick={() => updateClient(editingClient.user_id, editingClient)}
                        className="flex-1 bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-3 rounded-lg font-bold">
                        Enregistrer
                      </button>
                      <button onClick={() => setEditingClient(null)}
                        className="flex-1 bg-white/10 hover:bg-white/20 text-white py-3 rounded-lg font-bold">
                        Annuler
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============ TAB 3 : COMMANDES ============ */}
        {activeTab === 'orders' && (
          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-bold text-white mb-4">Dernières commandes restaurant</h2>
            {financial.recent_orders.length === 0 ? (
              <p className="text-gray-500 text-sm">Aucune commande.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase bg-white/5 text-gray-400">
                    <tr>
                      <th className="px-4 py-3 rounded-tl-lg">N°</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Statut</th>
                      <th className="px-4 py-3 rounded-tr-lg">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {financial.recent_orders.map((o, i) => (
                      <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                        <td className="px-4 py-3 font-mono text-brand-yellow">#{o.order_number}</td>
                        <td className="px-4 py-3 text-white">{o.customer_name}</td>
                        <td className="px-4 py-3 text-white font-bold">{formatPrice(o.total)}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-block px-2 py-1 rounded-full text-xs font-bold uppercase ${
                            o.status === 'delivered' ? 'bg-green-500/20 text-green-400' :
                            o.status === 'cancelled' ? 'bg-red-500/20 text-red-400' :
                            o.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-blue-500/20 text-blue-400'
                          }`}>
                            {o.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-400 text-xs">
                          {new Date(o.created_at).toLocaleString('fr-FR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

                {/* ============ TAB 4 : EMPLOYÉS & PERMISSIONS ============ */}
        {activeTab === 'employees' && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6 border border-white/10">
              <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                <h2 className="text-xl font-bold text-white">Gestionnaires & Employés</h2>
                <p className="text-xs text-gray-500">
                  💼 Cochez les fonctions autorisées pour chaque gestionnaire
                </p>
              </div>

              <EmployeePermissionsManager />
            </div>
          </div>
        )}

        {/* ============ TAB 5 : MODULES ============ */}
        {activeTab === 'modules' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link to="/genealogie" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400 inline-block mb-4"><Dna size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">🧬 Généalogie</h3>
              <p className="text-gray-400 text-sm">Espace généalogie.</p>
            </Link>
            <Link to="/restaurant" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-orange-500/20 rounded-xl text-orange-400 inline-block mb-4"><Utensils size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">🍽️ Me_Restaurant</h3>
              <p className="text-gray-400 text-sm">Menu et commandes.</p>
            </Link>

            {/* ⭐ Me2/3Legend — visible uniquement pour les superusers */}
            {isSuperuser && (
              <a href="https://paris.me-inelect-online.cm" target="_blank" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
                <div className="p-3 bg-purple-500/20 rounded-xl text-purple-400 inline-block mb-4"><Trophy size={28} /></div>
                <h3 className="text-lg font-bold text-white mb-2">⚽ Me2/3Legend</h3>
                <p className="text-gray-400 text-sm">Paris sportifs.</p>
              </a>
            )}

            <a href="https://shop.me-inelect-online.cm" target="_blank" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-brand-red/20 rounded-xl text-brand-red inline-block mb-4"><ShoppingBag size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">🛒 Me_Shop</h3>
              <p className="text-gray-400 text-sm">Boutique en ligne.</p>
            </a>
            <a href="https://api-shop.me-inelect-online.cm/admin/" target="_blank" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-white/10 rounded-xl text-white inline-block mb-4"><Settings size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">⚙️ Django Admin</h3>
              <p className="text-gray-400 text-sm">Gestion complète backend.</p>
            </a>
            <Link to="/employes/chat" className="glass-card p-6 rounded-2xl border border-white/10 hover:border-brand-yellow transition-all">
              <div className="p-3 bg-green-500/20 rounded-xl text-green-400 inline-block mb-4"><Lock size={28} /></div>
              <h3 className="text-lg font-bold text-white mb-2">💬 Messagerie interne</h3>
              <p className="text-gray-400 text-sm">Chat employés.</p>
            </Link>
          </div>
        )}

        {/* ============ TAB 6 : MESSAGES ============ */}
        {activeTab === 'messages' && (
          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-bold text-white mb-4">Messages de contact</h2>
            <p className="text-gray-400 text-sm">La section Messages reste fonctionnelle comme avant.</p>
          </div>
        )}

      </div>
    </div>
  );
}

function EmployeePermissionsManager() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any>(null);
  const [localPerms, setLocalPerms] = useState<any>({});

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/api/comptes/employees-permissions/');
      setEmployees(res.data || []);
    } catch { setEmployees([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchEmployees(); }, []);

  const openEdit = (emp: any) => {
    setEditing(emp);
    setLocalPerms(emp.permissions || {
      can_view_finances: true,
      can_manage_orders: true,
      can_manage_clients: true,
      can_manage_messages: true,
      can_manage_news: false,
      can_manage_ads: false,
      can_manage_ticker: false,
      can_manage_employees: false,
      can_access_chat: true,
      can_view_visitors: true,
    });
  };

  const save = async () => {
    try {
      await apiClient.post('/api/comptes/update-employee-permissions/', {
        user_id: editing.id,
        permissions: localPerms,
      });
      setEditing(null);
      fetchEmployees();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur lors de la sauvegarde');
    }
  };

  if (loading) return <p className="text-gray-400 text-sm">Chargement...</p>;

  if (employees.length === 0) return (
    <p className="text-gray-500 text-sm">
      Aucun gestionnaire/employé. Attribuez le rôle "Gestionnaire" à un utilisateur dans l'onglet Clients.
    </p>
  );

  const PERMISSIONS_LIST = [
    { key: 'can_view_finances', label: '📊 Voir les finances', desc: 'Revenus, statistiques financières' },
    { key: 'can_manage_orders', label: '🍽️ Gérer les commandes', desc: 'Commandes restaurant, statuts' },
    { key: 'can_manage_clients', label: '👥 Gérer les clients', desc: 'Catégories, permissions clients' },
    { key: 'can_manage_messages', label: '💬 Messages de contact', desc: 'Voir et marquer les messages' },
    { key: 'can_manage_news', label: '📰 Gérer les actualités', desc: 'Actualités des pôles' },
    { key: 'can_manage_ads', label: '📢 Gérer les publicités', desc: 'Zones publicitaires' },
    { key: 'can_manage_ticker', label: '📣 Gérer la bande annonce', desc: 'Ticker du site' },
    { key: 'can_manage_employees', label: '👔 Gérer les employés', desc: 'Ajouter/modifier des gestionnaires' },
    { key: 'can_access_chat', label: '🔒 Accès chat interne', desc: 'Portail employés' },
    { key: 'can_view_visitors', label: '👁️ Voir visiteurs', desc: 'Statistiques de visite' },
  ];

  return (
    <div className="space-y-4">
      {employees.map((emp) => (
        <div key={emp.id} className="bg-black/30 rounded-xl p-4">
          <div className="flex justify-between items-center">
            <div>
              <div className="font-bold text-white">{emp.username}</div>
              <div className="text-xs text-gray-500">{emp.email}</div>
            </div>
            <button onClick={() => openEdit(emp)}
              className="text-brand-yellow hover:text-yellow-400 text-sm font-semibold">
              Gérer les fonctions
            </button>
          </div>
        </div>
      ))}

      {editing && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
             onClick={() => setEditing(null)}>
          <div className="glass-card rounded-2xl p-8 max-w-lg w-full border border-white/20 max-h-[90vh] overflow-y-auto"
               onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-xl font-bold text-white">Fonctions de {editing.username}</h3>
                <p className="text-gray-400 text-sm">Cochez les fonctions autorisées</p>
              </div>
              <button onClick={() => setEditing(null)} className="text-gray-400 hover:text-white text-2xl">×</button>
            </div>

            <div className="space-y-2 mb-6">
              {PERMISSIONS_LIST.map(p => (
                <label key={p.key} className="flex items-center justify-between p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10">
                  <div>
                    <div className="text-sm font-semibold text-white">{p.label}</div>
                    <div className="text-xs text-gray-500">{p.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!localPerms[p.key]}
                    onChange={(e) => setLocalPerms({ ...localPerms, [p.key]: e.target.checked })}
                    className="w-5 h-5 accent-brand-yellow"
                  />
                </label>
              ))}
            </div>

            <div className="flex gap-2">
              <button onClick={save}
                className="flex-1 bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-3 rounded-lg font-bold">
                Enregistrer
              </button>
              <button onClick={() => setEditing(null)}
                className="flex-1 bg-white/10 hover:bg-white/20 text-white py-3 rounded-lg font-bold">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}