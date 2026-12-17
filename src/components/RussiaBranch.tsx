// src/components/RussiaBranch.tsx
import { motion } from 'framer-motion';
import { MapPin, Phone } from 'lucide-react';

export default function RussiaBranch() {
  return (
    <section id="russie" className="py-24 bg-gradient-to-b from-brand-dark to-black relative border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass rounded-3xl p-8 md:p-12 overflow-hidden relative">

          {/* Drapeau Russe Stylisé en fond */}
          <div className="absolute top-0 right-0 w-64 h-64 opacity-10 pointer-events-none">
            <div className="w-full h-1/3 bg-white"></div>
            <div className="w-full h-1/3 bg-blue-600"></div>
            <div className="w-full h-1/3 bg-red-600"></div>
          </div>

          <div className="flex flex-col items-center text-center relative z-10 max-w-3xl mx-auto">

            {/* ⭐ LOGO RUSSIE — EFFET PIÈCE DE MONNAIE ⭐ */}
            <div
              className="mb-8"
              style={{ perspective: '1000px' }}
            >
              <motion.div
                animate={{ rotateY: 360 }}
                transition={{ repeat: Infinity, duration: 10, ease: 'linear' }}
                style={{
                  transformStyle: 'preserve-3d',
                  position: 'relative',
                  width: '10rem',
                  height: '10rem',
                }}
              >
                {/* Face avant */}
                <div
                  className="absolute inset-0 rounded-full border-4 border-dashed border-brand-yellow/30 flex items-center justify-center"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="text-center">
                    <span className="text-6xl block mb-1">🇷🇺</span>
                    <span className="text-lg font-bold text-brand-yellow">ME INELECT</span>
                    <span className="text-xs block text-gray-400">Russie</span>
                  </div>
                </div>

                {/* Face arrière — même contenu, retourné */}
                <div
                  className="absolute inset-0 rounded-full border-4 border-dashed border-brand-yellow/30 flex items-center justify-center"
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                >
                  <div className="text-center">
                    <span className="text-6xl block mb-1">🇷🇺</span>
                    <span className="text-lg font-bold text-brand-yellow">ME INELECT</span>
                    <span className="text-xs block text-gray-400">Russie</span>
                  </div>
                </div>
              </motion.div>
            </div>

            <span className="text-brand-yellow font-bold tracking-wider uppercase text-sm mb-2 block">Succursale Internationale</span>
            <h2 className="text-4xl font-black mb-6">Notre bureau en Russie</h2>

            <p className="text-gray-300 mb-8 leading-relaxed">
              ME INELECT s'exporte ! Nous sommes fiers de vous annoncer l'ouverture de notre succursale en Russie.
              Que vous soyez étudiant, voyageur ou homme d'affaires, notre équipe locale vous accompagne dans toutes vos démarches
              (études, visas, traductions, cours de russe).
            </p>

            <ul className="flex flex-col md:flex-row gap-6 justify-center mb-8">
              <li className="flex items-center gap-3 text-gray-200 glass px-6 py-3 rounded-full">
                <MapPin className="text-brand-red" /> Moscou, Fédération de Russie
              </li>
              <li className="flex items-center gap-3 text-gray-200 glass px-6 py-3 rounded-full">
                <Phone className="text-brand-red" /> +7 996 447 09 14
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}