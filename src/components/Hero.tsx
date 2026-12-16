// src/components/Hero.tsx
import { motion } from 'framer-motion';
import { ArrowRight, Globe } from 'lucide-react';

export default function Hero() {
  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
      {/* Effets de fond */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-red rounded-full mix-blend-screen filter blur-[120px] opacity-30 animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-yellow rounded-full mix-blend-screen filter blur-[120px] opacity-20 animate-pulse delay-1000"></div>

      <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          
          {/* ⭐️ LOGO ME EN TOUPIE ⭐️ */}
          <div className="flex justify-center mb-8">
            <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full flex items-center justify-center animate-[spin_10s_linear_infinite]">
              {/* Cercles concentriques animés */}
              <div className="absolute inset-0 rounded-full border-2 border-dashed border-brand-yellow/40 animate-[spin_15s_linear_infinite_reverse]"></div>
              <div className="absolute inset-2 rounded-full border border-brand-red/50"></div>
              {/* Logo Image */}
              <img 
                src="/logo.png" 
                alt="ME INELECT Logo" 
                className="relative z-10 w-24 h-24 md:w-32 md:h-32 object-contain rounded-full shadow-[0_0_30px_rgba(225,29,72,0.6)]" 
              />
            </div>
          </div>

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
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="#activites" className="flex items-center justify-center gap-2 bg-brand-yellow text-brand-dark px-8 py-4 rounded-full font-bold text-lg hover:bg-yellow-400 transition-all shadow-glow-yellow hover:-translate-y-1">
              Découvrir nos pôles <ArrowRight size={20} />
            </a>
            <a href="https://paris.me-inelect-online.cm" className="flex items-center justify-center gap-2 glass px-8 py-4 rounded-full font-bold text-lg hover:bg-white/10 transition-all hover:-translate-y-1">
              Me2/3Legend
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  );
}