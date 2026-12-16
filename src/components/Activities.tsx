// src/components/Activities.tsx
import { ShoppingCart, Monitor, Ship, Plane, GraduationCap, Utensils, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';

const activities = [
  { id: 1, title: 'Commerce Général', desc: 'Vente de divers produits pour répondre à tous vos besoins.', icon: <ShoppingCart size={32} />, color: 'text-brand-red', bg: 'bg-brand-red/10' },
  { id: 2, title: 'Électronique & Informatique', desc: 'Matériels, accessoires et solutions informatiques de qualité.', icon: <Monitor size={32} />, color: 'text-brand-yellow', bg: 'bg-brand-yellow/10' },
  { id: 3, title: 'Import & Export', desc: 'Facilitation de vos opérations d\'importation et d\'exportation en toute sécurité.', icon: <Ship size={32} />, color: 'text-blue-400', bg: 'bg-blue-400/10' },
  { id: 4, title: 'Procédure de Voyage', desc: 'Assistance et accompagnement pour toutes vos démarches de voyage.', icon: <Plane size={32} />, color: 'text-green-400', bg: 'bg-green-400/10' },
  { id: 5, title: 'Cours de Langues', desc: 'Apprenez le Français, l\'Anglais ou le Russe avec nos formateurs experts.', icon: <GraduationCap size={32} />, color: 'text-purple-400', bg: 'bg-purple-400/10' },
  { id: 6, title: 'Restauration', desc: 'Découvrez notre espace dédié à la gastronomie et à la détente.', icon: <Utensils size={32} />, color: 'text-orange-400', bg: 'bg-orange-400/10', link: '#' },
];

export default function Activities() {
  return (
    <section id="activites" className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-4">Nos Pôles d'Activités</h2>
          <p className="text-gray-400 max-w-2xl mx-auto">Une structure solide répartie en plusieurs expertises pour vous accompagner au quotidien.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {activities.map((act, index) => (
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              whileInView={{ opacity: 1, y: 0 }} 
              viewport={{ once: true }} 
              transition={{ delay: index * 0.1 }}
              key={act.id} 
              className="glass-card p-8 rounded-2xl hover:bg-white/10 transition-all group cursor-pointer"
            >
              <div className={`${act.bg} ${act.color} w-16 h-16 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                {act.icon}
              </div>
              <h3 className="text-2xl font-bold mb-3 flex items-center justify-between">
                {act.title}
                <ArrowUpRight size={20} className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-yellow" />
              </h3>
              <p className="text-gray-400 leading-relaxed">{act.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}