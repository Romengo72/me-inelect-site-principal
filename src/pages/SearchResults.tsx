// src/pages/SearchResults.tsx
import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { Search, ArrowLeft, Loader, Newspaper, ShoppingBag, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';

interface Result {
  type: 'news' | 'product';
  id: number;
  title: string;
  excerpt: string;
  url: string;
  badge: string;
  color: string;
  external?: boolean;
}

export default function SearchResults() {
  const [params] = useSearchParams();
  const query = params.get('q') || '';
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [newQuery, setNewQuery] = useState(query);

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    apiClient.get(`/api/comptes/search/?q=${encodeURIComponent(query)}`)
      .then(res => setResults(res.data.results || []))
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [query]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (newQuery.trim().length >= 2) {
      window.location.href = `/recherche?q=${encodeURIComponent(newQuery.trim())}`;
    }
  };

  return (
    <div className="min-h-screen bg-brand-dark pt-24 pb-20 px-4">
      <div className="max-w-4xl mx-auto">

        <Link to="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-brand-yellow transition mb-6 text-sm">
          <ArrowLeft size={16} /> Retour à l'accueil
        </Link>

        <h1 className="text-3xl md:text-4xl font-black text-white mb-2">
          Résultats de recherche
        </h1>
        {query && (
          <p className="text-gray-400 mb-8">
            Pour : <span className="text-brand-yellow font-semibold">« {query} »</span>
          </p>
        )}

        {/* Barre de recherche */}
        <form onSubmit={handleSearch} className="mb-10">
          <div className="relative">
            <Search size={20} className="absolute left-4 top-4 text-gray-500" />
            <input
              type="text"
              value={newQuery}
              onChange={(e) => setNewQuery(e.target.value)}
              placeholder="Rechercher..."
              className="w-full bg-black/50 border border-white/10 rounded-xl pl-12 pr-4 py-4 text-white text-lg focus:outline-none focus:border-brand-yellow"
            />
          </div>
        </form>

        {loading ? (
          <div className="text-center text-gray-500 py-12">
            <Loader size={32} className="animate-spin mx-auto mb-4 text-brand-yellow" />
            Recherche en cours...
          </div>
        ) : results.length === 0 ? (
          <div className="text-center text-gray-500 py-12 glass-card rounded-2xl border border-white/10 p-12">
            <Search size={48} className="mx-auto mb-4 text-gray-600" />
            <p className="text-lg text-white mb-2">Aucun résultat</p>
            <p className="text-sm">
              Essayez avec d'autres mots-clés (ex: « HP », « russe », « voyage »...)
            </p>
          </div>
        ) : (
          <>
            <p className="text-gray-400 text-sm mb-6">
              {results.length} résultat{results.length > 1 ? 's' : ''} trouvé{results.length > 1 ? 's' : ''}
            </p>
            <div className="space-y-4">
              {results.map((r, i) => (
                <motion.div
                  key={`${r.type}-${r.id}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  {r.external ? (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block glass-card rounded-2xl p-6 border border-white/10 hover:border-brand-yellow transition-all group"
                    >
                      <ResultContent result={r} />
                    </a>
                  ) : (
                    <Link
                      to={r.url}
                      className="block glass-card rounded-2xl p-6 border border-white/10 hover:border-brand-yellow transition-all group"
                    >
                      <ResultContent result={r} />
                    </Link>
                  )}
                </motion.div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ResultContent({ result }: { result: Result }) {
  return (
    <div className="flex items-start gap-4">
      <div className="p-3 rounded-xl bg-white/5 text-brand-yellow flex-shrink-0">
        {result.type === 'news' ? <Newspaper size={22} /> : <ShoppingBag size={22} />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold uppercase ${result.color}`}>
            {result.badge}
          </span>
          <span className="text-xs text-gray-500 uppercase">
            {result.type === 'news' ? 'Actualité' : 'Produit'}
          </span>
        </div>
        <h3 className="text-lg font-bold text-white mb-2 group-hover:text-brand-yellow transition">
          {result.title}
        </h3>
        <p className="text-gray-400 text-sm line-clamp-2">{result.excerpt}</p>
      </div>
      {result.external && (
        <ExternalLink size={16} className="text-gray-500 mt-2 flex-shrink-0" />
      )}
    </div>
  );
}