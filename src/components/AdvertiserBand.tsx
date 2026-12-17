// src/components/AdvertiserBand.tsx
import { Mail, Phone, Handshake, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function AdvertiserBand() {
  return (
    <section className="py-12 bg-brand-dark relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl"
          style={{
            background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 50%, #0ea5e9 100%)',
          }}
        >
          {/* Éléments décoratifs */}
          <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full -mr-24 -mt-24 blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-brand-yellow/25 rounded-full -ml-24 -mb-24 blur-3xl pointer-events-none"></div>

          <div className="relative p-8 md:p-12 flex flex-col lg:flex-row items-center gap-8">
            {/* Texte */}
            <div className="flex-1 text-center lg:text-left">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase tracking-wider mb-4">
                <Handshake size={14} /> Annonceurs & Partenariats
              </span>
              <h2 className="text-2xl md:text-4xl font-black text-white mb-4 leading-tight">
                Devenez <span className="text-brand-yellow">annonceur</span> ou <span className="text-brand-yellow">partenaire</span> chez ME INELECT
              </h2>
              <p className="text-white/90 text-sm md:text-base max-w-2xl mb-2">
                Vous souhaitez promouvoir votre marque auprès de notre communauté ? Nos espaces publicitaires (bannières, articles sponsorisés) sont disponibles sur le site principal, Me_Shop et Me2/3Legend.
              </p>
              <p className="text-white/80 text-sm max-w-2xl">
                Discutons ensemble de votre partenariat sur mesure.
              </p>
            </div>

            {/* Boutons de contact */}
            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <a
                href="mailto:contact@me-inelect-online.cm?subject=Demande%20de%20partenariat%20publicitaire"
                className="flex items-center justify-center gap-2 bg-brand-yellow text-brand-dark px-6 py-3 rounded-full font-bold hover:bg-yellow-400 transition-all shadow-glow-yellow hover:scale-105 whitespace-nowrap"
              >
                <Mail size={18} /> Nous écrire
              </a>
              <a
                href="tel:+237658138176"
                className="flex items-center justify-center gap-2 bg-white/10 text-white px-6 py-3 rounded-full font-bold hover:bg-white/20 transition-all border border-white/30 whitespace-nowrap"
              >
                <Phone size={18} /> +237 658 138 176
              </a>
            </div>
          </div>

          {/* Lien discret vers la section publique */}
          <div className="bg-black/20 backdrop-blur-sm px-8 py-3 border-t border-white/10">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-white/70 text-xs">
                💡 Déjà annonceur ? Ajoutez vos campagnes depuis votre espace.
              </span>
              <Link
                to="/contact-partenaires"
                className="text-brand-yellow text-xs font-semibold inline-flex items-center gap-1 hover:underline"
              >
                En savoir plus <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}