// src/components/AdZone.tsx
import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { ExternalLink, Megaphone } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

interface Ad {
  id: number;
  title: string;
  subtitle: string;
  link_url: string | null;
  image: string | null;
  background_color: string;
  text_color: string;
  position: string;
  annonceur_name: string;
}

interface Props {
  position: 'hero' | 'middle' | 'bottom';
  className?: string;
}

// ⭐ Détecte si l'URL est externe (http:// ou https://)
function isExternalUrl(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://');
}

// ⭐ Normalise le chemin interne (ajoute "/" si manquant)
function normalizeInternalPath(url: string): string {
  return url.startsWith('/') ? url : `/${url}`;
}

export default function AdZone({ position, className = '' }: Props) {
  const [ads, setAds] = useState<Ad[]>([]);

  useEffect(() => {
    apiClient.get(`/api/comptes/ad-zones/?position=${position}`)
      .then(res => setAds(res.data))
      .catch(() => {});
  }, [position]);

  if (ads.length === 0) return null;

  // ⭐ Rendu interne : carte avec contenu
  const renderCardContent = (ad: Ad) => (
    <div className="p-6 relative" style={{ backgroundColor: ad.background_color }}>
      {ad.image && (
        <img src={ad.image} alt={ad.title}
             className="w-full h-40 object-cover rounded-lg mb-4" />
      )}
      <h3 className="text-xl font-bold mb-2" style={{ color: ad.text_color }}>
        {ad.title}
      </h3>
      {ad.subtitle && (
        <p className="text-sm opacity-90" style={{ color: ad.text_color }}>
          {ad.subtitle}
        </p>
      )}
      {ad.annonceur_name && (
        <p className="text-xs mt-3 opacity-75" style={{ color: ad.text_color }}>
          Proposé par {ad.annonceur_name}
        </p>
      )}
    </div>
  );

  return (
    <section className={`py-12 ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 mb-6 text-gray-500 text-xs uppercase tracking-wider">
          <Megaphone size={14} /> Espaces publicitaires
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ads.map((ad, i) => (
            <motion.div
              key={ad.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="rounded-2xl overflow-hidden shadow-xl border border-white/10 hover:border-brand-yellow transition-all group relative"
            >
              {/* ⭐ Lien : Link interne (SPA) OU <a> externe (nouvel onglet) */}
              {ad.link_url ? (
                isExternalUrl(ad.link_url) ? (
                  <a
                    href={ad.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                  >
                    {renderCardContent(ad)}
                    <ExternalLink
                      size={16}
                      className="absolute top-6 right-6 opacity-75 group-hover:opacity-100"
                      style={{ color: ad.text_color }}
                    />
                  </a>
                ) : (
                  // ⭐ Lien interne → React Router (pas de rechargement → pas de 404)
                  <Link to={normalizeInternalPath(ad.link_url)} className="block">
                    {renderCardContent(ad)}
                  </Link>
                )
              ) : (
                renderCardContent(ad)
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}