// src/components/PoleNewsSection.tsx
import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { Newspaper, Loader } from 'lucide-react';
import { motion } from 'framer-motion';

interface NewsItem {
  id: number;
  pole: string;
  pole_label: string;
  title: string;
  content: string;
  image: string | null;
  published_at: string;
}

const POLE_COLORS: Record<string, string> = {
  commerce: 'bg-brand-red/20 text-brand-red',
  informatique: 'bg-brand-yellow/20 text-brand-yellow',
  import_export: 'bg-blue-500/20 text-blue-400',
  voyage: 'bg-green-500/20 text-green-400',
  langues: 'bg-purple-500/20 text-purple-400',
  restauration: 'bg-orange-500/20 text-orange-400',
  russie: 'bg-red-500/20 text-red-300',
};

const POLES = [
  { id: 'commerce', label: 'Commerce' },
  { id: 'informatique', label: 'Informatique' },
  { id: 'import_export', label: 'Import/Export' },
  { id: 'voyage', label: 'Voyage' },
  { id: 'langues', label: 'Langues' },
  { id: 'restauration', label: 'Restauration' },
  { id: 'russie', label: 'Russie' },
];

export default function PoleNewsSection() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const url = filter === 'all'
      ? '/api/comptes/pole-news/?limit=100'
      : `/api/comptes/pole-news/?pole=${filter}&limit=100`;
    apiClient.get(url)
      .then(res => {
        // ⭐ Filtre client-side (sécurité) : même si l'API renvoie tout,
        //    on n'affiche QUE les news du pôle sélectionné
        const data: NewsItem[] = res.data || [];
        const filtered = filter === 'all'
          ? data
          : data.filter(n => n.pole === filter);
        setNews(filtered);
      })
      .catch(() => setNews([]))
      .finally(() => setLoading(false));
  }, [filter]);

  // ⭐ Toggle : cliquer sur un pôle actif le désactive → retour à "tout"
  const handlePoleClick = (poleId: string) => {
    setFilter(prev => (prev === poleId ? 'all' : poleId));
  };

  const activePole = POLES.find(p => p.id === filter);

  return (
    <section id="actualites" className="py-20 bg-gradient-to-b from-brand-dark to-black">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 text-brand-yellow mb-4">
            <Newspaper size={24} />
            <span className="text-sm font-bold uppercase tracking-wider">Actualités</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
            Les nouvelles de nos pôles
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Suivez les mises à jour et les annonces de chaque activité de ME INELECT.
          </p>
        </div>

        {/* Filtres par pôle — sans "Toutes" */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {POLES.map(p => (
            <button
              key={p.id}
              onClick={() => handlePoleClick(p.id)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                filter === p.id
                  ? 'bg-brand-yellow text-brand-dark'
                  : 'bg-white/5 text-gray-300 hover:bg-white/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* ⭐ Indicateur du pôle actif */}
        {activePole && (
          <div className="text-center mb-6">
            <span className="text-xs text-gray-500">
              Filtre actif : <strong className="text-brand-yellow">{activePole.label}</strong>
              {' '}(cliquez à nouveau pour tout afficher)
            </span>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="text-center text-gray-500 py-12">
            <Loader size={32} className="animate-spin mx-auto mb-4 text-brand-yellow" />
            Chargement des actualités...
          </div>
        ) : news.length === 0 ? (
          <div className="text-center text-gray-500 py-12">
            {filter === 'all'
              ? 'Aucune actualité pour le moment. Revenez bientôt !'
              : `Aucune actualité pour « ${activePole?.label} » pour le moment.`}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {news.map((item, i) => (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="glass-card rounded-2xl overflow-hidden border border-white/10 hover:border-brand-yellow transition-all group"
              >
                {item.image && (
                  <img src={item.image} alt={item.title}
                       className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-300" />
                )}
                <div className="p-6">
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-bold uppercase mb-3 ${
                    POLE_COLORS[item.pole] || 'bg-white/10 text-white'
                  }`}>
                    {item.pole_label}
                  </span>
                  <h3 className="text-lg font-bold text-white mb-2 line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-gray-400 text-sm line-clamp-3 mb-3">
                    {item.content}
                  </p>
                  <time className="text-xs text-gray-500">
                    {new Date(item.published_at).toLocaleDateString('fr-FR', {
                      year: 'numeric', month: 'long', day: 'numeric',
                    })}
                  </time>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}