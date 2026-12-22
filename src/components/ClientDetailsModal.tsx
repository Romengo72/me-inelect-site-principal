// src/components/ClientDetailsModal.tsx
import { useEffect, useState } from 'react';
import { X, User, Mail, Phone, MapPin, Calendar, ShoppingBag, Receipt, TrendingUp, Crown, Star, Zap, Users, Check, XCircle } from 'lucide-react';
import { apiClient } from '../api/client';

interface Props {
  userId: number;
  onClose: () => void;
}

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

export default function ClientDetailsModal({ userId, onClose }: Props) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'orders' | 'revenues'>('info');

  useEffect(() => {
    apiClient.get(`/api/comptes/clients/${userId}/details/`)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [userId]);

  const formatPrice = (p: string | number) => {
    const num = typeof p === 'string' ? parseFloat(p) : p;
    return new Intl.NumberFormat('fr-FR').format(num) + ' FCFA';
  };

  if (loading) return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="glass-card rounded-2xl p-8 max-w-lg w-full border border-white/20" onClick={e => e.stopPropagation()}>
        <p className="text-center text-gray-400">Chargement...</p>
      </div>
    </div>
  );

  if (!data) return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="glass-card rounded-2xl p-8 max-w-lg w-full border border-white/20" onClick={e => e.stopPropagation()}>
        <p className="text-center text-red-400">Erreur chargement des détails</p>
        <button onClick={onClose} className="mt-4 w-full bg-white/10 text-white py-2 rounded-lg">Fermer</button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="glass-card rounded-2xl p-6 max-w-3xl w-full border border-white/20 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-2xl font-bold text-white">{data.user.full_name}</h3>
            <p className="text-gray-400 text-sm">@{data.user.username} • {data.user.email}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-2">
            <X size={24} />
          </button>
        </div>

        {/* Catégorie */}
        <div className={`rounded-xl p-4 mb-6 bg-gradient-to-r ${CATEGORY_COLORS[data.profile.category]} border border-white/10`}>
          <div className="flex items-center gap-3">
            {CATEGORY_ICONS[data.profile.category]}
            <span className="text-white font-bold text-lg">{data.profile.category_label.toUpperCase()}</span>
            {data.profile.is_genealogy_subscriber && (
              <span className="ml-auto text-xs bg-white/20 px-2 py-1 rounded-full">🧬 Généalogie actif</span>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-black/30 rounded-xl p-4 text-center">
            <Receipt size={24} className="mx-auto text-brand-yellow mb-2" />
            <div className="text-2xl font-black text-white">{data.stats.orders_count}</div>
            <div className="text-xs text-gray-400">Commandes</div>
          </div>
          <div className="bg-black/30 rounded-xl p-4 text-center">
            <ShoppingBag size={24} className="mx-auto text-green-400 mb-2" />
            <div className="text-2xl font-black text-white">{formatPrice(data.stats.orders_total_spent)}</div>
            <div className="text-xs text-gray-400">Total dépensé</div>
          </div>
          <div className="bg-black/30 rounded-xl p-4 text-center">
            <TrendingUp size={24} className="mx-auto text-purple-400 mb-2" />
            <div className="text-2xl font-black text-white">{data.stats.recent_activity_7d}</div>
            <div className="text-xs text-gray-400">Activité 7j</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/10 mb-4">
          {[
            { id: 'info', label: 'Informations' },
            { id: 'orders', label: `Commandes (${data.recent_orders.length})` },
            { id: 'revenues', label: `Revenus (${data.recent_revenues.length})` },
          ].map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as any)}
              className={`px-4 py-2 text-sm font-semibold border-b-2 transition ${
                activeTab === t.id ? 'border-brand-yellow text-brand-yellow' : 'border-transparent text-gray-400 hover:text-white'
              }`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab: Infos */}
        {activeTab === 'info' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-black/30 rounded-lg p-3">
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1"><Phone size={12} /> Téléphone</div>
                <div className="text-white font-semibold">{data.profile.phone || '—'}</div>
              </div>
              <div className="bg-black/30 rounded-lg p-3">
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1"><MapPin size={12} /> Ville</div>
                <div className="text-white font-semibold">{data.profile.city || '—'}</div>
              </div>
              <div className="bg-black/30 rounded-lg p-3 col-span-2">
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1"><MapPin size={12} /> Adresse</div>
                <div className="text-white font-semibold">{data.profile.address || '—'}</div>
              </div>
              <div className="bg-black/30 rounded-lg p-3">
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1"><Calendar size={12} /> Inscrit le</div>
                <div className="text-white font-semibold">{new Date(data.user.date_joined).toLocaleDateString('fr-FR')}</div>
              </div>
              <div className="bg-black/30 rounded-lg p-3">
                <div className="flex items-center gap-2 text-xs text-gray-400 mb-1"><User size={12} /> Statut</div>
                <div className={`font-semibold ${data.user.is_active ? 'text-green-400' : 'text-red-400'}`}>
                  {data.user.is_active ? '✅ Actif' : '❌ Inactif'}
                </div>
              </div>
            </div>
            <div className="bg-black/30 rounded-lg p-3">
              <div className="text-xs text-gray-400 mb-2">Remises actives</div>
              <div className="flex gap-2 flex-wrap">
                {data.profile.shop_discount_percent > 0 && (
                  <span className="text-xs bg-brand-red/20 text-brand-red px-2 py-1 rounded">Shop -{data.profile.shop_discount_percent}%</span>
                )}
                {data.profile.restaurant_discount_percent > 0 && (
                  <span className="text-xs bg-orange-500/20 text-orange-400 px-2 py-1 rounded">Resto -{data.profile.restaurant_discount_percent}%</span>
                )}
                {data.profile.shop_discount_percent === 0 && data.profile.restaurant_discount_percent === 0 && (
                  <span className="text-xs text-gray-500">Aucune remise</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab: Commandes */}
        {activeTab === 'orders' && (
          data.recent_orders.length === 0 ? (
            <p className="text-center text-gray-500 py-8">Aucune commande</p>
          ) : (
            <div className="space-y-2">
              {data.recent_orders.map((o: any, i: number) => (
                <div key={i} className="bg-black/30 rounded-lg p-3 flex justify-between items-center">
                  <div>
                    <div className="font-mono text-brand-yellow text-sm">#{o.order_number}</div>
                    <div className="text-xs text-gray-400">{new Date(o.created_at).toLocaleDateString('fr-FR')} • {o.items_count} article{o.items_count > 1 ? 's' : ''}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-white">{formatPrice(o.total)}</div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      o.status === 'delivered' ? 'bg-green-500/20 text-green-400' :
                      o.status === 'cancelled' ? 'bg-red-500/20 text-red-400' :
                      'bg-yellow-500/20 text-yellow-400'
                    }`}>{o.status_display}</span>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Tab: Revenus */}
        {activeTab === 'revenues' && (
          data.recent_revenues.length === 0 ? (
            <p className="text-center text-gray-500 py-8">Aucun revenu</p>
          ) : (
            <div className="space-y-2">
              {data.recent_revenues.map((r: any, i: number) => (
                <div key={i} className="bg-black/30 rounded-lg p-3 flex justify-between">
                  <div>
                    <div className="text-sm font-semibold text-white">{r.description}</div>
                    <div className="text-xs text-gray-400">{r.source_label} • {new Date(r.created_at).toLocaleDateString('fr-FR')}</div>
                  </div>
                  <div className="font-bold text-green-400">+{formatPrice(r.amount)}</div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}