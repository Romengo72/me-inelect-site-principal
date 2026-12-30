// src/components/genealogy/FamilyVisibilityToggle.tsx
// ⭐ v3 : tous les changements nécessitent le bouton "Enregistrer" (plus d'auto-save)
import { useState, useEffect } from 'react';
import { Globe, Lock, Loader, CheckCircle, AlertCircle } from 'lucide-react';
import { apiClient } from '../../api/client';
import type { Family } from '../../types/genealogy';

interface Props {
  family: Family;
  onUpdated: () => void;
}

export default function FamilyVisibilityToggle({ family, onUpdated }: Props) {
  const [isPublic, setIsPublic] = useState<boolean>(false);
  const [alias, setAlias] = useState<string>('');
  const [allowContact, setAllowContact] = useState<boolean>(true);
  const [initialState, setInitialState] = useState({ isPublic: false, alias: '', allowContact: true });
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    apiClient
      .get(`/api/genealogy/families/${family.id}/`)
      .then(res => {
        const state = {
          isPublic: !!res.data.is_public,
          alias: res.data.public_alias || '',
          allowContact: res.data.allow_contact ?? true,
        };
        setIsPublic(state.isPublic);
        setAlias(state.alias);
        setAllowContact(state.allowContact);
        setInitialState(state);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [family.id]);

  const hasChanges =
    isPublic !== initialState.isPublic ||
    alias !== initialState.alias ||
    allowContact !== initialState.allowContact;

  const extractError = (err: any, fallback: string): string => {
    const data = err?.response?.data;
    if (!data) return err?.message || 'Erreur réseau.';
    if (typeof data === 'string') return data;
    if (data.error) return String(data.error);
    if (data.detail) return String(data.detail);
    return fallback;
  };

  const handleSave = async () => {
    setError(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      await apiClient.post(`/api/genealogy/families/${family.id}/toggle-public/`, {
        is_public: isPublic,
        public_alias: alias,
        allow_contact: allowContact,
      });
      setInitialState({ isPublic, alias, allowContact });
      setSuccessMsg('✅ Paramètres enregistrés.');
      if (onUpdated) onUpdated();
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      console.error('[VisibilityToggle] save error:', err);
      setError(extractError(err, "Erreur lors de l'enregistrement."));
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) {
    return (
      <div className="glass-card rounded-2xl border border-white/10 p-6 flex items-center gap-2">
        <Loader className="animate-spin text-brand-yellow" size={16} />
        <span className="text-gray-400">Chargement…</span>
      </div>
    );
  }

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

      {successMsg && (
        <div className="bg-green-500/20 border border-green-500/30 text-green-300 text-sm p-3 rounded-lg mb-4 flex items-center gap-2">
          <CheckCircle size={16} /> {successMsg}
        </div>
      )}
      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-lg mb-4 flex items-start gap-2">
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Toggle — met à jour le state local UNIQUEMENT (pas de save auto) */}
        <label className="flex items-center gap-3 cursor-pointer bg-white/5 rounded-lg p-3 hover:bg-white/10 transition">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={e => setIsPublic(e.target.checked)}
            disabled={saving}
            className="w-5 h-5 accent-brand-yellow"
          />
          <div className="flex-1">
            <p className="text-white font-semibold">
              {isPublic ? '✅ Famille publique' : '🔒 Famille privée'}
            </p>
            <p className="text-xs text-gray-400">
              {isPublic
                ? 'Visible dans la recherche inter-familles'
                : 'Non trouvable par les autres utilisateurs'}
            </p>
          </div>
        </label>

        {/* Champs visibles seulement si public */}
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
                disabled={saving}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow disabled:opacity-50"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allowContact}
                onChange={e => setAllowContact(e.target.checked)}
                disabled={saving}
                className="accent-brand-yellow"
              />
              <span className="text-sm text-gray-300">
                Accepter les demandes de contact
              </span>
            </label>
          </>
        )}

        {/* Bouton Enregistrer — TOUJOURS visible */}
        <button
          onClick={handleSave}
          disabled={saving || !hasChanges}
          className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-2.5 rounded-lg font-bold transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {saving ? (
            <><Loader size={16} className="animate-spin" /> Enregistrement…</>
          ) : hasChanges ? (
            '💾 Enregistrer les paramètres'
          ) : (
            '✓ Paramètres à jour'
          )}
        </button>

        {hasChanges && (
          <p className="text-xs text-orange-400 text-center">
            ⚠️ Vous avez des modifications non enregistrées
          </p>
        )}
      </div>
    </div>
  );
}