// src/components/Hero.tsx
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Globe, Megaphone } from 'lucide-react';
import { apiClient } from '../api/client';
import SearchBar from './SearchBar';

interface SiteSettings {
  ticker_enabled: boolean;
  ticker_text: string;
  ticker_speed: number;
}

export default function Hero() {
  const [settings, setSettings] = useState<SiteSettings>({
    ticker_enabled: true,
    ticker_text: 'Bienvenue chez ME INELECT — Votre partenaire, nos solutions !',
    ticker_speed: 25,
  });

  useEffect(() => {
    apiClient.get('/api/comptes/site-settings/')
      .then(res => {
        setSettings(prev => ({
          ticker_enabled: res.data?.ticker_enabled ?? prev.ticker_enabled,
          ticker_text: res.data?.ticker_text || prev.ticker_text,
          ticker_speed: res.data?.ticker_speed || prev.ticker_speed,
        }));
      })
      .catch(() => {});
  }, []);

  const tickerDuration = Math.max(15, settings.ticker_speed || 25);
  const tickerText = settings.ticker_text || 'Bienvenue chez ME INELECT !';

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-red rounded-full mix-blend-screen filter blur-[120px] opacity-30 animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-yellow rounded-full mix-blend-screen filter blur-[120px] opacity-20 animate-pulse delay-1000"></div>

      <div className="relative z-10 text-center px-4 max-w-4xl mx-auto w-full">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>

          {/* ⭐ LOGO — CERCLE NOIR + BORD ROUGE + EFFET PIÈCE ⭐ */}
          <div className="flex justify-center mb-12" style={{ perspective: '1000px' }}>
            <div className="relative w-32 h-32 md:w-40 md:h-40">
              {/* Halo lumineux derrière */}
              <div
                className="absolute inset-0 rounded-full blur-2xl opacity-70 pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(225,29,72,0.6), transparent 70%)' }}
              ></div>

              {/* Pièce en rotation 3D */}
              <motion.div
                animate={{ rotateY: 360 }}
                transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
                style={{ transformStyle: 'preserve-3d', position: 'relative', width: '100%', height: '100%' }}
              >
                {/* FACE AVANT — cercle rouge sur fond noir */}
                <div
                  className="absolute inset-0 rounded-full bg-brand-dark border-4 border-brand-red overflow-hidden shadow-[0_0_30px_rgba(225,29,72,0.7)]"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <img
                    src="/logo.png"
                    alt="ME INELECT Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* FACE ARRIÈRE — même badge */}
                <div
                  className="absolute inset-0 rounded-full bg-brand-dark border-4 border-brand-red overflow-hidden shadow-[0_0_30px_rgba(225,29,72,0.7)]"
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                >
                  <img
                    src="/logo.png"
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover"
                  />
                </div>
              </motion.div>
            </div>
          </div>

          {/* Bande annonce */}
          {settings.ticker_enabled && (
            <div className="mb-8 rounded-full overflow-hidden border border-white/10 shadow-lg">
              <div className="flex items-center gap-3 py-2.5 px-4"
                style={{ background: 'linear-gradient(to right, #b91c1c, #ea580c, #b91c1c)' }}>
                <Megaphone size={18} className="flex-shrink-0 text-white" />
                <div className="flex-1 overflow-hidden">
                  <motion.div animate={{ x: ['-25%', '0%'] }}
                    transition={{ repeat: Infinity, duration: tickerDuration, ease: 'linear' }}
                    style={{ display: 'inline-flex' }}>
                    {[0, 1, 2, 3].map(i => (
                      <span key={i} className="px-8 whitespace-nowrap font-semibold text-sm text-white"
                        style={{ textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                        {tickerText}
                      </span>
                    ))}
                  </motion.div>
                </div>
              </div>
            </div>
          )}

          <span className="inline-flex items-center gap-2 py-1 px-4 rounded-full bg-white/5 border border-white/10 text-brand-yellow text-sm font-semibold mb-6">
            <Globe size={16} /> Votre partenaire, nos solutions !
          </span>

          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
            L'excellence à votre service avec <br />
            <span className="text-gradient">ME INELECT</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-300 mb-10 max-w-2xl mx-auto">
            Commerce général, informatique, import/export, voyages et formations linguistiques.
            Découvrez un écosystème complet conçu pour votre réussite.
          </p>

          {/* Barre de recherche */}
          <div className="mb-8">
            <SearchBar variant="hero" />
          </div>

          <div className="flex justify-center">
            <a href="#activites"
              className="flex items-center justify-center gap-2 bg-brand-yellow text-brand-dark px-10 py-4 rounded-full font-bold text-lg hover:bg-yellow-400 transition-all shadow-glow-yellow hover:-translate-y-1">
              Découvrir nos pôles <ArrowRight size={20} />
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  );
}