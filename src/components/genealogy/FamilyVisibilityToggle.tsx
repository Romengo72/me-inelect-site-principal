// src/components/genealogy/FamilyVisibilityToggle.tsx
// ⭐ Phase 5.3 — Toggle public/privé + alias + allow_contact
import { useState, useEffect } from 'react';
import { Globe, Lock, Loader, CheckCircle, AlertCircle } from 'lucide-react';
import { apiClient } from '../../api/client';
import type { Family } from '../../types/genealogy';

interface Props {
  family: Family;
  onUpdated: () => void;
}

export default function FamilyVisibilityToggle({ family, onUpdated }: Props) {
  const [isPublic, setIsPublic] = useState(false);
  const [alias, setAlias] = useState('');
  const [allowContact, setAllowContact] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Charge l'état actuel
  useEffect(() => {
    apiClient
      .get(`/api/genealogy/families/${family.id}/`)
      .then(res => {
        setIsPublic(!!res.data.is_public);
        setAlias(res.data.public_alias || '');
        setAllowContact(res.data.allow_contact ?? true);
      })
      .catch(() => {});
  }, [family.id]);

  const handleToggle = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await apiClient.post(`/api/genealogy/families/${family.id}/toggle-public/`, {
        is_public: !isPublic,
        public_alias: alias,
        allow_contact: allowContact,
      });
      setIsPublic(!isPublic);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      if (onUpdated) onUpdated();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erreur.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAlias = async () => {
    setSaving(true);
    setError(null);
    try {
      await apiClient.post(`/api/genealogy/families/${family.id}/toggle-public/`, {
        public_alias: alias,
        allow_contact: allowContact,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erreur.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="glass-card rounded-2xl border border-white/10 p-6">
      <h3 className="text-white font-bold text-lg mb-2 flex items-center gap-2">
        {isPublic ? (
          <Globe size={18} className="text-green-400" />
        ) : (
          <Lock size={18} className="text-gray-400" />
        )}
        Visibilité dans la recherche publique
      </h3>
      <p className="text-gray-400 text-sm mb-4">
        Si votre famille est <strong>publique</strong>, d'autres utilisateurs
        peuvent la trouver en recherchant un nom. Vous pouvez utiliser un{' '}
        <strong>alias anonymisé</strong> pour ne pas exposer le vrai nom.
      </p>

      <div className="space-y-4">
        {/* Toggle public */}
        <label className="flex items-center gap-3 cursor-pointer bg-white/5 rounded-lg p-3 hover:bg-white/10 transition">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={handleToggle}
            disabled={saving}
            className="w-5 h-5 accent-brand-yellow"
          />
          <div className="flex-1">
            <p className="text-white font-semibold">
              {isPublic ? 'Famille publique' : 'Famille privée'}
            </p>
            <p className="text-xs text-gray-400">
              {isPublic
                ? 'Visible dans la recherche inter-familles'
                : 'Non trouvable par les autres utilisateurs'}
            </p>
          </div>
        </label>

        {/* Alias + contact autorisé (si public) */}
        {isPublic && (
          <>
            <div>
              <label className="text-xs text-gray-400 block mb-1">
                Alias public (affiché aux autres familles)
              </label>
              <input
                type="text"
                value={alias}
                onChange={e => setAlias(e.target.value)}
                placeholder={`ex: Famille ${family.name}`}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allowContact}
                onChange={e => setAllowContact(e.target.checked)}
                className="accent-brand-yellow"
              />
              <span className="text-sm text-gray-300">
                Accepter les demandes de contact
              </span>
            </label>

            <button
              onClick={handleSaveAlias}
              disabled={saving}
              className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-2.5 rounded-lg font-bold transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving ? (
                <><Loader size={16} className="animate-spin" /> Enregistrement…</>
              ) : (
                'Enregistrer les paramètres'
              )}
            </button>
          </>
        )}

        {saved && (
          <div className="bg-green-500/20 border border-green-500/30 text-green-300 text-sm p-2 rounded-lg flex items-center gap-2">
            <CheckCircle size={14} /> Paramètres enregistrés
          </div>
        )}
        {error && (
          <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-2 rounded-lg flex items-center gap-2">
            <AlertCircle size={14} /> {error}
          </div>
        )}
      </div>
    </div>
  );
}