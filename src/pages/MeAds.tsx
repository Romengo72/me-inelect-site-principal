// src/pages/MeAds.tsx
import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check, Mail, Phone, CreditCard, Smartphone, Building2,
  Zap, Star, Crown, Send, HelpCircle, ArrowLeft,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const PLANS = [
  {
    id: 'basique',
    name: 'Basique',
    priceMonthly: 25000,
    priceYearly: 240000,
    icon: <Zap size={28} />,
    gradient: 'from-blue-500 to-blue-700',
    features: [
      '1 bannière publicitaire (position "middle")',
      '1 actualité par mois dans "Les nouvelles des pôles"',
      'Lien direct vers votre site',
      'Statistiques de clics basiques',
      'Diffusion sur le site principal',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    priceMonthly: 75000,
    priceYearly: 720000,
    icon: <Star size={28} />,
    gradient: 'from-purple-500 to-purple-700',
    popular: true,
    features: [
      '3 bannières publicitaires (hero + middle + bottom)',
      '5 actualités par mois',
      'Positionnement prioritaire dans les zones',
      'Lien direct vers votre site',
      'Statistiques détaillées (impressions, clics, CTR)',
      'Diffusion sur site principal + Me_Shop',
      'Support prioritaire par email',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    priceMonthly: 200000,
    priceYearly: 1920000,
    icon: <Crown size={28} />,
    gradient: 'from-brand-red to-orange-500',
    features: [
      'Bannières publicitaires illimitées',
      '15 actualités par mois',
      'Positionnement prioritaire garanti',
      'Bande annonce défilante dédiée',
      'Rapport hebdomadaire PDF',
      'Diffusion sur TOUTES les plateformes (site principal + Me_Shop + Me2/3Legend)',
      'Ligne directe avec l\'équipe ME INELECT',
      'Article de blog dédié (1/mois)',
    ],
  },
];

const PAYMENT_METHODS = [
  {
    icon: <Smartphone size={28} />,
    title: 'Mobile Money',
    desc: 'MTN Mobile Money, Orange Money',
    details: 'Paiement instantané depuis votre téléphone',
  },
  {
    icon: <CreditCard size={28} />,
    title: 'Carte bancaire',
    desc: 'Visa, Mastercard',
    details: 'Via notre passerelle sécurisée CinetPay',
  },
  {
    icon: <Building2 size={28} />,
    title: 'Virement bancaire',
    desc: 'Pour les paiements annuels',
    details: 'Facture officielle fournie sous 48h',
  },
];

export default function MeAds() {
  const [isYearly, setIsYearly] = useState(false);
  const [sent, setSent] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    plan: 'pro',
    message: '',
  });

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('fr-FR').format(price) + ' FCFA';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(
      `Demande de partenariat Me_Ads — Plan ${formData.plan}`
    );
    const body = encodeURIComponent(
      `Nom : ${formData.name}\n` +
      `Email : ${formData.email}\n` +
      `Téléphone : ${formData.phone}\n` +
      `Entreprise : ${formData.company || '—'}\n` +
      `Plan choisi : ${formData.plan}\n` +
      `Facturation : ${isYearly ? 'Annuel (-20%)' : 'Mensuel'}\n\n` +
      `Message :\n${formData.message || '—'}`
    );
    window.location.href = `mailto:contact@me-inelect-online.cm?subject=${subject}&body=${body}`;
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-brand-dark pt-24 pb-20">

      {/* HERO */}
      <section className="relative py-16 px-4 overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-600 rounded-full mix-blend-screen filter blur-[150px] opacity-30 pointer-events-none"></div>
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <Link to="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-brand-yellow transition mb-6 text-sm">
            <ArrowLeft size={16} /> Retour à l'accueil
          </Link>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/20 text-purple-300 text-sm font-bold uppercase mb-6">
              <Star size={16} /> Me_Ads — Programmes publicitaires
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-white mb-6">
              Faites briller votre marque sur <span className="text-gradient">ME INELECT</span>
            </h1>
            <p className="text-lg text-gray-300 max-w-2xl mx-auto">
              Nos espaces publicitaires sont disponibles pour les entreprises, boutiques, prestataires et services qui veulent toucher notre communauté au Cameroun et à l'international.
            </p>
          </motion.div>
        </div>
      </section>

      {/* PRICING */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">

          {/* Toggle Mensuel / Annuel */}
          <div className="flex justify-center mb-12">
            <div className="inline-flex bg-white/5 rounded-full p-1 border border-white/10">
              <button
                onClick={() => setIsYearly(false)}
                className={`px-6 py-2 rounded-full font-semibold text-sm transition-all ${
                  !isYearly ? 'bg-brand-yellow text-brand-dark' : 'text-gray-300'
                }`}
              >
                Mensuel
              </button>
              <button
                onClick={() => setIsYearly(true)}
                className={`px-6 py-2 rounded-full font-semibold text-sm transition-all flex items-center gap-2 ${
                  isYearly ? 'bg-brand-yellow text-brand-dark' : 'text-gray-300'
                }`}
              >
                Annuel <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded-full">-20%</span>
              </button>
            </div>
          </div>

          {/* Grille des plans */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PLANS.map((plan, i) => {
              const price = isYearly ? plan.priceYearly : plan.priceMonthly;
              const monthlyEq = isYearly ? Math.round(plan.priceYearly / 12) : plan.priceMonthly;
              return (
                <motion.div
                  key={plan.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className={`relative glass-card rounded-3xl p-8 border ${
                    plan.popular ? 'border-brand-yellow shadow-glow-yellow md:scale-105' : 'border-white/10'
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-yellow text-brand-dark px-4 py-1 rounded-full text-xs font-bold uppercase">
                      ⭐ Populaire
                    </div>
                  )}

                  <div className={`inline-block p-3 rounded-xl bg-gradient-to-br ${plan.gradient} text-white mb-4`}>
                    {plan.icon}
                  </div>
                  <h3 className="text-2xl font-black text-white mb-2">{plan.name}</h3>

                  <div className="mb-6">
                    <div className="text-4xl font-black text-brand-yellow">
                      {formatPrice(price)}
                    </div>
                    <div className="text-sm text-gray-400 mt-1">
                      {isYearly ? (
                        <>par an <span className="text-green-400">(≈ {formatPrice(monthlyEq)}/mois)</span></>
                      ) : (
                        'par mois'
                      )}
                    </div>
                  </div>

                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feat, j) => (
                      <li key={j} className="flex items-start gap-2 text-sm text-gray-300">
                        <Check size={16} className="text-green-400 mt-0.5 flex-shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <a
                    href="#contact-form"
                    onClick={() => setFormData(f => ({ ...f, plan: plan.id }))}
                    className={`block text-center py-3 rounded-full font-bold transition-all ${
                      plan.popular
                        ? 'bg-brand-yellow text-brand-dark hover:bg-yellow-400'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    Choisir {plan.name}
                  </a>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* MÉTHODES DE PAIEMENT */}
      <section className="py-16 px-4 bg-black/30">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-black text-white text-center mb-12">
            Moyens de paiement acceptés
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PAYMENT_METHODS.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-card rounded-2xl p-6 border border-white/10 text-center"
              >
                <div className="inline-block p-4 rounded-full bg-brand-yellow/20 text-brand-yellow mb-4">
                  {m.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{m.title}</h3>
                <p className="text-brand-yellow text-sm font-semibold mb-2">{m.desc}</p>
                <p className="text-gray-400 text-sm">{m.details}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 bg-blue-500/10 border border-blue-500/30 rounded-2xl p-6 max-w-3xl mx-auto">
            <h4 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <HelpCircle size={20} className="text-blue-400" /> Facturation
            </h4>
            <ul className="text-gray-300 text-sm space-y-2">
              <li>• <strong className="text-white">Facture officielle</strong> envoyée par email sous 48h après paiement</li>
              <li>• <strong className="text-white">Renouvellement automatique</strong> — vous pouvez annuler à tout moment</li>
              <li>• <strong className="text-white">Pause possible</strong> pour les abonnements annuels (max 2 mois)</li>
              <li>• <strong className="text-white">Réduction de 20%</strong> sur les paiements annuels</li>
              <li>• <strong className="text-white">Période d'essai</strong> : 7 jours satisfait ou remboursé sur le premier mois</li>
            </ul>
          </div>
        </div>
      </section>

      {/* FORMULAIRE */}
      <section id="contact-form" className="py-16 px-4">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-black text-white text-center mb-4">Demander un devis</h2>
          <p className="text-gray-400 text-center mb-10">
            Remplissez ce formulaire et nous vous contacterons sous 24h pour finaliser votre campagne.
          </p>

          {sent ? (
            <div className="bg-green-500/20 border border-green-500/30 rounded-2xl p-8 text-center">
              <div className="text-4xl mb-4">✅</div>
              <h3 className="text-2xl font-bold text-white mb-2">Merci !</h3>
              <p className="text-gray-300">
                Votre client email s'est ouvert. Envoyez le message pour finaliser votre demande.
              </p>
              <p className="text-gray-400 text-sm mt-4">
                Vous pouvez aussi nous joindre au{' '}
                <a href="tel:+237658138176" className="text-brand-yellow">+237 658 138 176</a>
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-8 border border-white/10 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-300 mb-1">Nom complet *</label>
                  <input
                    type="text" required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-1">Email *</label>
                  <input
                    type="email" required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-1">Téléphone *</label>
                  <input
                    type="tel" required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-1">Entreprise</label>
                  <input
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-1">Plan choisi *</label>
                <select
                  value={formData.plan}
                  onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow"
                >
                  <option value="basique">Basique — {formatPrice(25000)}/mois</option>
                  <option value="pro">Pro — {formatPrice(75000)}/mois</option>
                  <option value="premium">Premium — {formatPrice(200000)}/mois</option>
                </select>
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-1">Message / besoins spécifiques</label>
                <textarea
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Décrivez votre activité, vos objectifs de campagne..."
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-brand-yellow resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <Send size={18} /> Envoyer ma demande
              </button>
            </form>
          )}

          {/* Contact direct */}
          <div className="mt-8 text-center">
            <p className="text-gray-400 mb-4">Ou contactez-nous directement :</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a href="mailto:contact@me-inelect-online.cm"
                 className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-full font-semibold transition-all">
                <Mail size={18} /> contact@me-inelect-online.cm
              </a>
              <a href="tel:+237658138176"
                 className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-full font-semibold transition-all">
                <Phone size={18} /> +237 658 138 176
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}