// src/pages/GestionnaireDashboard.tsx
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Users, DollarSign, LogOut, ArrowLeft, BarChart3, Receipt,
  MessageSquare, TrendingUp, Clock, Check, X, Briefcase,
  Utensils, ShoppingBag, Settings,
} from 'lucide-react';
import { motion } from 'framer-motion';

type Tab = 'financial' | 'clients' | 'orders' | 'messages';

interface Permissions {
  can_view_finances: boolean;
  can_manage_orders: boolean;
  can_manage_clients: boolean;
  can_manage_messages: boolean;
  can_manage_news: boolean;
  can_manage_ads: boolean;
  can_manage_ticker: boolean;
  can_manage_employees: boolean;
  can_access_chat: boolean;
  can_view_visitors: boolean;
}

export default function GestionnaireDashboard() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('financial');
  const [permissions, setPermissions] = useState<Permissions | null>(null);
  const [financial, setFinancial] = useState<any>(null);
  const [clients, setClients] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const permsRes = await apiClient.get('/api/comptes/my-permissions/');
      setPermissions(permsRes.data.permissions);

      const promises: Promise<any>[] = [];
      if (permsRes.data.permissions.can_view_finances) {
        promises.push(apiClient.get('/api/comptes/financial-dashboard/'));
      }
      if (permsRes.data.permissions.can_manage_clients) {
        promises.push(apiClient.get('/api/comptes/clients/'));
      }
      if (permsRes.data.permissions.can_manage_messages) {
        promises.push(apiClient.get('/api/comptes/contact/messages/'));
      }

      const results = await Promise.allSettled(promises);
      const [finRes, cliRes, msgRes] = results;

      if (finRes?.status === 'fulfilled') setFinancial(finRes.value.data);
      if (cliRes?.status === 'fulfilled') setClients(cliRes.value.data || []);
      if (msgRes?.status === 'fulfilled') setMessages(msgRes.value.data || []);
    } catch (err: any) {
      if (err.response?.status === 403 || err.response?.status === 401) {
        setError("Accès refusé. Vous n'êtes pas gestionnaire.");
      } else {
        setError("Erreur de connexion au serveur.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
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

  if (!permissions) return null;

  const formatPrice = (p: string | number) => {
    const num = typeof p === 'string' ? parseFloat(p) : p;
    return new Intl.NumberFormat('fr-FR').format(num) + ' FCFA';
  };

  const tabs: { id: Tab; label: string; icon: any; show: boolean }[] = [
    { id: 'financial', label: 'Finances', icon: <BarChart3 size={18} />, show: permissions.can_view_finances },
    { id: 'clients', label: 'Clients', icon: <Users size={18} />, show: permissions.can_manage_clients },
    { id: 'orders', label: 'Commandes', icon: <Receipt size={18} />, show: permissions.can_manage_orders },
    { id: 'messages', label: 'Messages', icon: <MessageSquare size={18} />, show: permissions.can_manage_messages },
  ];

  return (
    <div className="min-h-screen bg-brand-dark pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-black text-white">Tableau de Bord Gestionnaire</h1>
            <p className="text-gray-400 mt-1 flex items-center gap-2">
              <span className="text-brand-yellow font-semibold">{user?.username}</span>
              <span className="text-xs bg-blue-600 px-2 py-1 rounded-full flex items-center gap-1">
                <Briefcase size={11} /> Gestionnaire
              </span>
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

        {/* Info */}
        <div className="glass-card rounded-xl p-4 mb-6 border border-blue-500/30 bg-blue-500/5">
          <p className="text-blue-300 text-sm">
            💼 Vous êtes connecté en tant que <strong>Gestionnaire</strong>.
            Les onglets affichés correspondent aux fonctions qui vous ont été attribuées par l'administrateur.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-white/10 pb-4">
          {tabs.filter(t => t.show).map(tab => (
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

        {/* FINANCES */}
        {activeTab === 'financial' && financial && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="glass-card p-6 rounded-2xl border border-white/10">
                <div className="p-3 bg-green-500/20 rounded-xl text-green-400 inline-block mb-4"><DollarSign size={24} /></div>
                <p className="text-gray-400 text-sm">Total cumulé</p>
                <h3 className="text-3xl font-black text-white mt-1">{formatPrice(financial.revenues.total)}</h3>
              </div>
              <div className="glass-card p-6 rounded-2xl border border-white/10">
                <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400 inline-block mb-4"><Clock size={24} /></div>
                <p className="text-gray-400 text-sm">Aujourd'hui</p>
                <h3 className="text-3xl font-black text-white mt-1">{formatPrice(financial.revenues.today)}</h3>
              </div>
              <div className="glass-card p-6 rounded-2xl border border-white/10">
                <div className="p-3 bg-purple-500/20 rounded-xl text-purple-400 inline-block mb-4"><TrendingUp size={24} /></div>
                <p className="text-gray-400 text-sm">7 derniers jours</p>
                <h3 className="text-3xl font-black text-white mt-1">{formatPrice(financial.revenues.week)}</h3>
              </div>
              <div className="glass-card p-6 rounded-2xl border border-white/10">
                <div className="p-3 bg-yellow-500/20 rounded-xl text-yellow-400 inline-block mb-4"><Receipt size={24} /></div>
                <p className="text-gray-400 text-sm">30 derniers jours</p>
                <h3 className="text-3xl font-black text-white mt-1">{formatPrice(financial.revenues.month)}</h3>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6 border border-white/10">
              <h2 className="text-xl font-bold text-white mb-4">Revenus par source</h2>
              {financial.revenues.by_source.length === 0 ? (
                <p className="text-gray-500 text-sm">Aucun revenu enregistré.</p>
              ) : (
                <div className="space-y-3">
                  {financial.revenues.by_source.map((s: any, i: number) => {
                    const total = parseFloat(financial.revenues.total) || 1;
                    const percent = (parseFloat(s.total) / total) * 100;
                    return (
                      <div key={s.source} className="bg-black/30 rounded-xl p-4">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-white font-semibold">{s.label}</span>
                          <span className="text-brand-yellow font-bold">{formatPrice(s.total)}</span>
                        </div>
                        <div className="w-full h-2 bg-black/50 rounded-full overflow-hidden">
                          <div className="h-full rounded-full"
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
                        <th className="px-4 py-3 rounded-tr-lg text-right">Montant</th>
                      </tr>
                    </thead>
                    <tbody>
                      {financial.recent_revenues.map((r: any, i: number) => (
                        <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                          <td className="px-4 py-3 text-gray-400 text-xs">{new Date(r.created_at).toLocaleString('fr-FR')}</td>
                          <td className="px-4 py-3 text-brand-yellow text-xs font-semibold uppercase">{r.source}</td>
                          <td className="px-4 py-3 text-gray-300">{r.description}</td>
                          <td className="px-4 py-3 text-right font-bold text-green-400">+{formatPrice(r.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CLIENTS */}
        {activeTab === 'clients' && (
          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-bold text-white mb-4">Clients ({clients.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase bg-white/5 text-gray-400">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg">Client</th>
                    <th className="px-4 py-3">Catégorie</th>
                    <th className="px-4 py-3">Généalogie</th>
                    <th className="px-4 py-3 rounded-tr-lg">Remises</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c: any) => (
                    <tr key={c.user_id} className="border-b border-white/5 hover:bg-white/5">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{c.username}</div>
                        <div className="text-xs text-gray-500">{c.email}</div>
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
                      <td className="px-4 py-3 text-gray-300">
                        Shop: {c.shop_discount_percent}% | Resto: {c.restaurant_discount_percent}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* COMMANDES */}
        {activeTab === 'orders' && financial && (
          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-bold text-white mb-4">Commandes restaurant</h2>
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
                    {financial.recent_orders.map((o: any, i: number) => (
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
                        <td className="px-4 py-3 text-gray-400 text-xs">{new Date(o.created_at).toLocaleString('fr-FR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* MESSAGES */}
        {activeTab === 'messages' && (
          <div className="glass-card rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-bold text-white mb-4">Messages de contact ({messages.length})</h2>
            {messages.length === 0 ? (
              <p className="text-gray-500 text-sm">Aucun message.</p>
            ) : (
              <div className="space-y-3">
                {messages.map((m: any) => (
                  <div key={m.id} className={`glass-card p-4 rounded-xl border ${m.is_read ? 'border-white/10' : 'border-brand-yellow'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      {!m.is_read && <span className="w-2 h-2 bg-brand-red rounded-full animate-pulse"></span>}
                      <span className="font-bold text-white">{m.name}</span>
                      <span className="text-gray-400 text-sm">&lt;{m.email}&gt;</span>
                    </div>
                    <p className="text-brand-yellow text-sm font-semibold mb-1">{m.subject}</p>
                    <p className="text-gray-300 text-sm">{m.message}</p>
                    <p className="text-gray-500 text-xs mt-2">{new Date(m.created_at).toLocaleString('fr-FR')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}