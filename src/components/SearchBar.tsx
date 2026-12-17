// src/components/SearchBar.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';

interface Props {
  variant?: 'hero' | 'navbar';
}

export default function SearchBar({ variant = 'hero' }: Props) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      navigate(`/recherche?q=${encodeURIComponent(query.trim())}`);
      setQuery('');
    }
  };

  if (variant === 'navbar') {
    return (
      <form onSubmit={handleSubmit} className="relative">
        <Search size={14} className="absolute left-2.5 top-2.5 text-gray-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher..."
          className="w-40 bg-white/5 border border-white/10 rounded-full pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-yellow focus:w-56 transition-all"
        />
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xl mx-auto">
      <div className="relative">
        <Search size={20} className="absolute left-4 top-4 text-gray-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un produit, une actualité..."
          className="w-full bg-black/50 border border-white/20 rounded-full pl-12 pr-32 py-4 text-white text-base focus:outline-none focus:border-brand-yellow"
        />
        <button
          type="submit"
          className="absolute right-2 top-2 bg-brand-yellow text-brand-dark px-6 py-2 rounded-full font-bold hover:bg-yellow-400 transition-all"
        >
          Rechercher
        </button>
      </div>
    </form>
  );
}