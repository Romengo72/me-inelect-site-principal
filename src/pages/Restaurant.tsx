// src/pages/Restaurant.tsx
import { motion } from 'framer-motion';
import { Utensils } from 'lucide-react';

export default function Restaurant() {
  return (
    <div className="min-h-screen bg-brand-dark pt-32 pb-20 px-4 flex items-center justify-center">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-2xl">
        <div className="inline-block p-6 rounded-full bg-orange-500/20 mb-6 text-orange-400">
          <Utensils size={64} />
        </div>
        <h1 className="text-4xl md:text-5xl font-black mb-4 text-white">
          Me_Restaurant
        </h1>
        <p className="text-xl text-gray-300 mb-8">
          Notre espace gastronomie arrive très bientôt !
        </p>
        <p className="text-gray-400">
          Découvrez prochainement notre carte, nos spécialités camerounaises et nos services de traiteur.
          En attendant, contactez-nous au <span className="text-brand-yellow font-semibold">+237 658 138 176</span>.
        </p>
      </motion.div>
    </div>
  );
}