// src/components/genealogy/IdentitySearchForm.tsx
// ⭐ Phase 5.3 — Recherche identité inter-familles
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Loader, AlertCircle, Users, MapPin, Calendar,
  Send, CheckCircle, X,
} from 'lucide-react';
import { genealogyApi } from '../../api/genealogy';
import type { IdentitySearchResult } from '../../types/genealogy';

interface Props {
  myFamilyId: number;
  myMembers: Array<{ id: number; first_name: string; last_name: string }>;
  onRefresh?: () => void;
}

export default function IdentitySearchForm({ myFamilyId, myMembers, onRefresh }: Props) {
  const [form, setForm] = useState({
    first_name: '', last_name: '', birth_year: '', birth_place: '', region: '',
  });
  const [results, setResults] = useState<IdentitySearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contacting, setContacting] = useState<IdentitySearchResult | null>(null);
  const [contactMsg, setContactMsg] = useState('');
  const [contactFrom, setContactFrom] = useState<number | ''>('');
  const [sending, setSending] = useState(false);
  const [sentOk, setSentOk] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.first_name.trim() && !form.last_name.trim()) {
      setError('Entrez au moins un nom ou prénom.');
      return;
    }
    setError(null);
    setLoading(true);
    setSearched(false);
    try {
      const response = await genealogyApi.searchIdentity({
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        birth_year: form.birth_year ? parseInt(form.birth_year) : undefined,
        birth_place: form.birth_place.trim() || undefined,
        region: form.region.trim() || undefined,
      });
      setResults(response.results);
      setSearched(true);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Erreur de recherche.');
    } finally {
      setLoading(false);
    }
  };

  const openContactModal = (result: IdentitySearchResult) => {
    setContacting(result);
    setContactMsg(
      `Bonjour,\n\nJe pense que ${result.first_name} ${result.last_name} ` +
      `(${result.birth_year || 'année inconnue'}) pourrait être lié(e) à ma famille. ` +
      `Pouvons-nous échanger pour vérifier ?\n\nCordialement.`
    );
    setContactFrom('');
    setSentOk(false);
  };

  const handleSendContact = async () => {
    if (!contacting || !contactMsg.trim()) return;
    setSending(true);
    setError(null);
    try {
      await genealogyApi.sendContactRequest(myFamilyId, {
        target_family_id: contacting.family_id,
        message: contactMsg,
        matched_member_to: contacting.member_id,
        matched_member_from: contactFrom || undefined,
        match_score: contacting.score,
      });
      setSentOk(true);
      setTimeout(() => {
        setContacting(null);
        if (onRefresh) onRefresh();
      }, 1500);
    } catch (err: any) {
      setError(err?.response?.data?.error || "Erreur d'envoi.");
    } finally {
      setSending(false);
    }
  };

  const update = (k: keyof typeof form, v: string) =>
    setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-6">
      {/* Formulaire */}
      <form
        onSubmit={handleSearch}
        className="glass-card rounded-2xl border border-white/10 p-6"
      >
        <h3 className="text-white font-bold text-lg mb-1 flex items-center gap-2">
          <Search size={18} className="text-brand-yellow" />
          Recherche d'origines
        </h3>
        <p className="text-gray-400 text-sm mb-4">
          Entrez les informations d'un ancêtre ou d'un parent pour rechercher
          des correspondances dans toutes les familles publiques ME INELECT.
        </p>

        <div className="grid grid-cols-2 gap-3 mb-3">
          <input
            type="text"
            placeholder="Prénom"
            value={form.first_name}
            onChange={e => update('first_name', e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
          />
          <input
            type="text"
            placeholder="Nom"
            value={form.last_name}
            onChange={e => update('last_name', e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
          />
        </div>
        <div className="grid grid-cols-3 gap-3 mb-4">
          <input
            type="number"
            placeholder="Année naissance"
            value={form.birth_year}
            onChange={e => update('birth_year', e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
          />
          <input
            type="text"
            placeholder="Lieu naissance"
            value={form.birth_place}
            onChange={e => update('birth_place', e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
          />
          <input
            type="text"
            placeholder="Région / pays"
            value={form.region}
            onChange={e => update('region', e.target.value)}
            className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
          />
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-lg mb-3 flex items-center gap-2">
            <AlertCircle size={14} /> {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-3 rounded-xl font-bold transition disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <><Loader size={16} className="animate-spin" /> Recherche…</>
          ) : (
            <><Search size={16} /> Rechercher dans les familles publiques</>
          )}
        </button>
      </form>

      {/* Résultats */}
      {searched && (
        <div className="glass-card rounded-2xl border border-white/10 p-6">
          <h3 className="text-white font-bold text-lg mb-4">
            {results.length === 0
              ? 'Aucune correspondance'
              : `${results.length} correspondance${results.length > 1 ? 's' : ''}`}
          </h3>

          {results.length === 0 ? (
            <p className="text-gray-400 text-sm">
              Essayez avec des noms plus courts ou sans accents.
              <br />
              Note : seules les familles ayant activé la visibilité publique apparaissent.
            </p>
          ) : (
            <div className="space-y-3">
              {results.map(r => (
                <motion.div
                  key={`${r.family_id}-${r.member_id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white/5 rounded-xl p-4 border border-white/10"
                >
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h4 className="text-white font-bold text-lg">
                          {r.first_name} {r.last_name}
                        </h4>
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-brand-yellow/20 text-brand-yellow">
                          {r.score}% match
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
                        {r.birth_year && (
                          <span className="flex items-center gap-1">
                            <Calendar size={12} /> {r.birth_year}
                          </span>
                        )}
                        {r.birth_place && (
                          <span className="flex items-center gap-1">
                            <MapPin size={12} /> {r.birth_place}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Users size={12} /> {r.family_alias}
                        </span>
                        <span>G{r.generation}</span>
                      </div>
                      <p className="text-[10px] text-gray-500 mt-1">
                        Correspondance sur : {r.matched_on.join(', ')}
                      </p>
                    </div>
                    <button
                      onClick={() => openContactModal(r)}
                      className="bg-brand-yellow hover:bg-yellow-400 text-brand-dark px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition"
                    >
                      <Send size={14} /> Contacter
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal de contact */}
      <AnimatePresence>
        {contacting && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 z-50"
              onClick={() => !sending && setContacting(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={e => e.stopPropagation()}
            >
              <div className="bg-brand-dark border border-white/10 rounded-2xl w-full max-w-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-white font-bold text-lg">Demande de contact</h3>
                  <button
                    onClick={() => !sending && setContacting(null)}
                    className="text-gray-400 hover:text-white"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="bg-white/5 rounded-lg p-3 mb-4">
                  <p className="text-xs text-gray-400 mb-1">Famille cible</p>
                  <p className="text-white font-semibold">{contacting.family_alias}</p>
                  <p className="text-sm text-gray-300 mt-1">
                    {contacting.first_name} {contacting.last_name}
                    {contacting.birth_year && ` · ${contacting.birth_year}`}
                  </p>
                </div>

                {myMembers.length > 0 && (
                  <div className="mb-4">
                    <label className="text-xs text-gray-400 block mb-1">
                      Quel membre de votre famille est concerné ?
                    </label>
                    <select
                      value={contactFrom}
                      onChange={e => setContactFrom(e.target.value ? Number(e.target.value) : '')}
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
                    >
                      <option value="">— Facultatif —</option>
                      {myMembers.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.first_name} {m.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="mb-4">
                  <label className="text-xs text-gray-400 block mb-1">Message</label>
                  <textarea
                    rows={6}
                    value={contactMsg}
                    onChange={e => setContactMsg(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-yellow resize-none"
                  />
                </div>

                {sentOk ? (
                  <div className="bg-green-500/20 border border-green-500/30 text-green-300 p-3 rounded-lg flex items-center gap-2">
                    <CheckCircle size={16} /> Demande envoyée avec succès !
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setContacting(null)}
                      disabled={sending}
                      className="flex-1 bg-white/10 hover:bg-white/20 text-white py-2.5 rounded-lg font-semibold transition"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={handleSendContact}
                      disabled={sending || contactMsg.length < 10}
                      className="flex-1 bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-2.5 rounded-lg font-bold transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {sending ? (
                        <><Loader size={16} className="animate-spin" /> Envoi…</>
                      ) : (
                        <><Send size={16} /> Envoyer</>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}