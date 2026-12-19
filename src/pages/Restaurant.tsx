// src/pages/Restaurant.tsx
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Utensils, ShoppingCart, Plus, Minus, X, Clock, Star,
  CheckCircle, ArrowLeft, Trash2, Send, Crown, Lock, LogIn,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: string;
  base_price: string;
  image: string | null;
  is_featured: boolean;
  preparation_time: string;
}
interface Category {
  id: number;
  name: string;
  description: string;
  icon: string;
  items: MenuItem[];
}
interface CartItem extends MenuItem {
  quantity: number;
}

const CART_STORAGE_KEY = 'me_restaurant_cart';

export default function Restaurant() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [menu, setMenu] = useState<Category[]>([]);
  const [clientCategory, setClientCategory] = useState('simple');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);

  // ⭐ Panier persistant depuis localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutMode, setCheckoutMode] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    customer_email: '',
    delivery_type: 'delivery',
    address: '',
    table_number: '',
    payment_method: 'cash',
    notes: '',
  });

  // ⭐ Pré-remplissage du formulaire
  useEffect(() => {
    if (user) {
      setForm(prev => ({
        ...prev,
        customer_name: prev.customer_name || user.username || '',
        customer_email: prev.customer_email || user.email || '',
      }));
    }
  }, [user]);

  // ⭐ Sauvegarde automatique du panier dans localStorage
  useEffect(() => {
    try {
      if (cart.length > 0) {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      } else {
        localStorage.removeItem(CART_STORAGE_KEY);
      }
    } catch { /* ignore */ }
  }, [cart]);

  useEffect(() => {
    apiClient.get('/api/restaurant/menu/')
      .then(res => {
        const data = res.data || {};
        setMenu(data.categories || []);
        setClientCategory(data.client_category || 'simple');
        setDiscountPercent(data.restaurant_discount_percent || 0);
        if (data.categories && data.categories.length > 0) {
          setActiveCategory(data.categories[0].id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (id: number) => setCart(prev => prev.filter(i => i.id !== id));

  const updateQuantity = (id: number, qty: number) => {
    if (qty <= 0) return removeFromCart(id);
    setCart(prev => prev.map(i => i.id === id ? { ...i, quantity: qty } : i));
  };

  const cartTotal = cart.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const deliveryFee = form.delivery_type === 'delivery' ? 1000 : 0;
  const grandTotal = cartTotal + deliveryFee;

  const formatPrice = (p: string | number) => {
    const num = typeof p === 'string' ? parseFloat(p) : p;
    return new Intl.NumberFormat('fr-FR').format(num) + ' FCFA';
  };

  // ⭐ Vérification auth au checkout
  const handleCheckoutClick = () => {
    if (!user) {
      navigate('/login', { state: { from: '/restaurant' } });
      return;
    }
    setCheckoutMode(true);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const response = await apiClient.post('/api/restaurant/orders/', {
        ...form,
        items: cart.map(i => ({ menu_item_id: i.id, quantity: i.quantity })),
      });
      setOrderSuccess(response.data);
      setCart([]);
      localStorage.removeItem(CART_STORAGE_KEY);
      setCheckoutMode(false);
      setCartOpen(false);
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError('Vous devez être connecté pour commander.');
        setTimeout(() => navigate('/login', { state: { from: '/restaurant' } }), 1500);
      } else {
        setError(err.response?.data?.error || 'Erreur lors de la commande.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark pt-32 pb-20 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (orderSuccess) {
    return (
      <div className="min-h-screen bg-brand-dark pt-32 pb-20 px-4">
        <div className="max-w-lg mx-auto">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            className="glass-card rounded-3xl p-10 border border-white/10 text-center">
            <div className="inline-block p-4 rounded-full bg-green-500/20 mb-4">
              <CheckCircle className="text-green-400" size={64} />
            </div>
            <h1 className="text-3xl font-black text-white mb-2">Commande confirmée !</h1>
            <p className="text-gray-400 mb-6">Merci pour votre commande chez ME INELECT Restaurant.</p>

            <div className="bg-black/30 rounded-2xl p-6 mb-6">
              <p className="text-gray-400 text-sm mb-1">Numéro de commande</p>
              <p className="text-2xl font-black text-brand-yellow mb-4">#{orderSuccess.order_number}</p>
              <p className="text-gray-400 text-sm mb-1">Total à payer</p>
              <p className="text-3xl font-black text-white">{formatPrice(orderSuccess.total)}</p>
            </div>

            <p className="text-gray-400 text-sm mb-6">
              Nous vous appellerons au numéro fourni pour confirmer votre commande.
            </p>

            <div className="flex flex-col gap-3">
              <Link to="/" className="bg-brand-yellow text-brand-dark py-3 rounded-xl font-bold hover:bg-yellow-400 transition">
                Retour à l'accueil
              </Link>
              <button onClick={() => setOrderSuccess(null)}
                className="bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl font-bold transition">
                Nouvelle commande
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  const currentCategory = menu.find(c => c.id === activeCategory);

  return (
    <div className="min-h-screen bg-brand-dark pt-24 pb-20">

      {/* ⭐ Bannière si non connecté */}
      {!user && (
        <div className="max-w-6xl mx-auto px-4 mb-6">
          <div className="glass-card rounded-2xl p-4 border border-brand-yellow/30 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <Lock size={20} className="text-brand-yellow" />
              <div>
                <p className="text-white font-semibold">Connectez-vous pour commander</p>
                <p className="text-gray-400 text-xs">La commande est réservée aux utilisateurs inscrits</p>
              </div>
            </div>
            <Link to="/login" state={{ from: '/restaurant' }}
                  className="flex items-center gap-2 bg-brand-yellow text-brand-dark px-4 py-2 rounded-full font-bold text-sm hover:bg-yellow-400 transition">
              <LogIn size={14} /> Connexion / Inscription
            </Link>
          </div>
        </div>
      )}

      {/* HERO */}
      <section className="relative py-12 px-4 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-500 rounded-full mix-blend-screen filter blur-[150px] opacity-20 pointer-events-none"></div>
        <div className="max-w-6xl mx-auto relative z-10 text-center">
          <Link to="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-brand-yellow transition mb-4 text-sm">
            <ArrowLeft size={16} /> Retour à l'accueil
          </Link>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <div className="inline-block p-4 rounded-full bg-orange-500/20 mb-4 text-orange-400">
              <Utensils size={48} />
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-white mb-4">Me_Restaurant</h1>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">
              Découvrez notre cuisine, nos spécialités camerounaises et nos plats faits maison.
            </p>

            {clientCategory !== 'simple' && (
              <div className="inline-flex items-center gap-2 mt-6 px-4 py-2 rounded-full bg-gradient-to-r from-purple-600 to-orange-500 text-white font-bold">
                <Crown size={16} />
                Vous êtes {clientCategory.toUpperCase()}
                {discountPercent > 0 && <span>— Remise {discountPercent}%</span>}
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* MENU */}
      {menu.length === 0 ? (
        <div className="max-w-4xl mx-auto px-4 py-12 text-center">
          <div className="glass-card rounded-2xl p-12 border border-white/10">
            <Utensils size={48} className="mx-auto text-gray-500 mb-4" />
            <p className="text-gray-400">Le menu sera bientôt disponible.</p>
          </div>
        </div>
      ) : (
        <section className="max-w-6xl mx-auto px-4">
          <div className="flex gap-2 overflow-x-auto pb-4 mb-8 -mx-4 px-4">
            {menu.map(cat => (
              <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
                className={`flex-shrink-0 px-5 py-3 rounded-full font-bold text-sm transition-all flex items-center gap-2 ${
                  activeCategory === cat.id
                    ? 'bg-brand-yellow text-brand-dark'
                    : 'bg-white/5 text-gray-300 hover:bg-white/10'
                }`}>
                {cat.icon && <span className="text-lg">{cat.icon}</span>}
                {cat.name}
              </button>
            ))}
          </div>

          {currentCategory && (
            <div>
              {currentCategory.description && (
                <p className="text-gray-400 text-sm mb-6 italic">{currentCategory.description}</p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {currentCategory.items.map((item, i) => {
                  const hasDiscount = parseFloat(item.price) < parseFloat(item.base_price);
                  return (
                    <motion.div key={item.id}
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                      className="glass-card rounded-2xl overflow-hidden border border-white/10 hover:border-brand-yellow transition-all group">
                      {item.image && (
                        <div className="relative h-48 overflow-hidden">
                          <img src={item.image} alt={item.name}
                               className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                          {item.is_featured && (
                            <div className="absolute top-3 right-3 bg-brand-yellow text-brand-dark px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                              <Star size={12} /> Populaire
                            </div>
                          )}
                        </div>
                      )}
                      <div className="p-6">
                        <h3 className="text-lg font-bold text-white mb-1">{item.name}</h3>
                        {item.description && (
                          <p className="text-gray-400 text-sm mb-3 line-clamp-2">{item.description}</p>
                        )}
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            {hasDiscount && (
                              <p className="text-xs text-gray-500 line-through">{formatPrice(item.base_price)}</p>
                            )}
                            <span className="text-2xl font-black text-brand-yellow">{formatPrice(item.price)}</span>
                          </div>
                          {item.preparation_time && (
                            <span className="text-xs text-gray-500 flex items-center gap-1">
                              <Clock size={12} /> {item.preparation_time}
                            </span>
                          )}
                        </div>
                        <button onClick={() => addToCart(item)}
                          className="w-full bg-brand-red hover:bg-red-700 text-white py-2.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2">
                          <Plus size={18} /> Ajouter au panier
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Bouton panier flottant */}
      {cartCount > 0 && !cartOpen && (
        <motion.button initial={{ y: 100 }} animate={{ y: 0 }} onClick={() => setCartOpen(true)}
          className="fixed bottom-24 right-6 z-40 bg-brand-yellow text-brand-dark px-6 py-4 rounded-full font-bold shadow-2xl hover:scale-105 transition-all flex items-center gap-3">
          <ShoppingCart size={22} />
          <span>Voir panier ({cartCount})</span>
          <span className="bg-brand-dark text-brand-yellow px-2 py-1 rounded-full text-sm">
            {formatPrice(cartTotal)}
          </span>
        </motion.button>
      )}

      {/* Modal panier */}
      {cartOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
             onClick={() => setCartOpen(false)}>
          <motion.div initial={{ y: '100%' }} animate={{ y: 0 }}
            className="bg-brand-dark w-full sm:max-w-2xl sm:rounded-3xl max-h-[90vh] flex flex-col"
            onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <h2 className="text-2xl font-black text-white">
                {checkoutMode ? 'Finaliser la commande' : 'Mon panier'}
              </h2>
              <button onClick={() => setCartOpen(false)} className="text-gray-400 hover:text-white">
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {!checkoutMode ? (
                cart.length === 0 ? (
                  <p className="text-center text-gray-500 py-12">Votre panier est vide</p>
                ) : (
                  <div className="space-y-3">
                    {cart.map(item => (
                      <div key={item.id} className="flex items-center gap-4 bg-black/30 rounded-xl p-4">
                        {item.image && (
                          <img src={item.image} alt={item.name}
                               className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-white truncate">{item.name}</h3>
                          <p className="text-brand-yellow font-semibold">{formatPrice(item.price)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center">
                            <Minus size={14} />
                          </button>
                          <span className="w-8 text-center font-bold text-white">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center">
                            <Plus size={14} />
                          </button>
                          <button onClick={() => removeFromCart(item.id)}
                            className="w-8 h-8 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400 flex items-center justify-center ml-2">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="border-t border-white/10 pt-4 mt-4">
                      <div className="flex justify-between text-2xl font-black text-brand-yellow">
                        <span>Total</span>
                        <span>{formatPrice(cartTotal)}</span>
                      </div>
                    </div>
                  </div>
                )
              ) : (
                <form onSubmit={handleSubmitOrder} className="space-y-4">
                  {error && (
                    <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-3 text-red-300 text-sm">
                      {error}
                    </div>
                  )}
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Nom complet *</label>
                    <input type="text" required value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Téléphone *</label>
                    <input type="tel" required placeholder="+237 ..." value={form.customer_phone}
                      onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Email</label>
                    <input type="email" value={form.customer_email}
                      onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Mode de réception</label>
                    <select value={form.delivery_type}
                      onChange={(e) => setForm({ ...form, delivery_type: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow">
                      <option value="delivery">🛵 Livraison à domicile (+1000 FCFA)</option>
                      <option value="pickup">🛍️ À emporter</option>
                      <option value="dine_in">🍽️ Sur place</option>
                    </select>
                  </div>
                  {form.delivery_type === 'delivery' && (
                    <div>
                      <label className="block text-sm text-gray-300 mb-1">Adresse *</label>
                      <textarea required rows={2} value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder="Quartier, rue, point de repère..."
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow resize-none" />
                    </div>
                  )}
                  {form.delivery_type === 'dine_in' && (
                    <div>
                      <label className="block text-sm text-gray-300 mb-1">Numéro de table</label>
                      <input type="text" value={form.table_number}
                        onChange={(e) => setForm({ ...form, table_number: e.target.value })}
                        placeholder="Ex: Table 5"
                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow" />
                    </div>
                  )}
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Mode de paiement</label>
                    <select value={form.payment_method}
                      onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow">
                      <option value="cash">💵 Espèces à la livraison</option>
                      <option value="cash_on_pickup">💵 Espèces au retrait</option>
                      <option value="mobile_money">📱 Mobile Money</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">Notes</label>
                    <textarea rows={2} value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder="Instructions spéciales..."
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow resize-none" />
                  </div>
                  <div className="bg-black/30 rounded-xl p-4">
                    <div className="flex justify-between text-sm text-gray-300 mb-1">
                      <span>Sous-total</span><span>{formatPrice(cartTotal)}</span>
                    </div>
                    {deliveryFee > 0 && (
                      <div className="flex justify-between text-sm text-gray-300 mb-1">
                        <span>Livraison</span><span>{formatPrice(deliveryFee)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-xl font-black text-brand-yellow pt-2 border-t border-white/10">
                      <span>Total</span><span>{formatPrice(grandTotal)}</span>
                    </div>
                  </div>
                  <button type="submit" disabled={submitting}
                    className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold py-4 rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                    {submitting ? 'Envoi...' : <><Send size={18} /> Confirmer la commande</>}
                  </button>
                </form>
              )}
            </div>

            {!checkoutMode && cart.length > 0 && (
              <div className="p-6 border-t border-white/10">
                <button onClick={handleCheckoutClick}
                  className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2">
                  {user ? (
                    <>Commander maintenant — {formatPrice(cartTotal)}</>
                  ) : (
                    <><LogIn size={18} /> Connectez-vous pour commander</>
                  )}
                </button>
              </div>
            )}
            {checkoutMode && (
              <div className="p-6 border-t border-white/10">
                <button onClick={() => setCheckoutMode(false)}
                  className="w-full bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl font-semibold transition">
                  ← Retour au panier
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}