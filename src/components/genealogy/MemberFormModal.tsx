// src/components/genealogy/MemberFormModal.tsx
// ⭐ v5 : modes create + edit + gestion erreur
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader, Users, Heart, AlertCircle, UserPlus } from 'lucide-react';
import type { FamilyMember, Gender } from '../../types/genealogy';

interface Props {
  open: boolean;
  mode: 'create' | 'edit';
  member: FamilyMember | null;   // null en mode create
  familyId: number;
  allMembers: FamilyMember[];
  onClose: () => void;
  onSave: (id: number, payload: Partial<FamilyMember>) => Promise<void>;
  onCreate: (payload: Partial<FamilyMember>) => Promise<void>;
}

export default function MemberFormModal({
  open, mode, member, familyId, allMembers, onClose, onSave, onCreate,
}: Props) {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    maiden_name: '',
    gender: 'M' as Gender,
    birth_date: '',
    death_date: '',
    birth_place: '',
    death_place: '',
    biography: '',
    is_living: true,
    parent_ids: [] as number[],
    spouse_ids: [] as number[],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (mode === 'edit' && member) {
      setForm({
        first_name: member.first_name || '',
        last_name: member.last_name || '',
        maiden_name: member.maiden_name || '',
        gender: member.gender || 'M',
        birth_date: member.birth_date || '',
        death_date: member.death_date || '',
        birth_place: member.birth_place || '',
        death_place: member.death_place || '',
        biography: member.biography || '',
        is_living: member.is_living ?? true,
        parent_ids: member.parent_ids || [],
        spouse_ids: member.spouse_ids || [],
      });
    } else {
      setForm({
        first_name: '', last_name: '', maiden_name: '', gender: 'M',
        birth_date: '', death_date: '', birth_place: '', death_place: '',
        biography: '', is_living: true, parent_ids: [], spouse_ids: [],
      });
    }
  }, [open, mode, member]);

  const update = <K extends keyof typeof form>(k: K, v: typeof form[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  const toggleRelation = (key: 'parent_ids' | 'spouse_ids', id: number) => {
    setForm(f => {
      const list = f[key];
      const newList = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
      return { ...f, [key]: newList };
    });
  };

  const extractError = (err: any): string => {
    const data = err?.response?.data;
    if (!data) return err?.message || 'Erreur réseau.';
    if (typeof data === 'string') return data;
    if (data.error) return String(data.error);
    if (data.detail) return String(data.detail);
    if (data.non_field_errors) {
      return Array.isArray(data.non_field_errors)
        ? String(data.non_field_errors[0])
        : String(data.non_field_errors);
    }
    const firstKey = Object.keys(data)[0];
    if (firstKey) {
      const val = data[firstKey];
      const msg = Array.isArray(val) ? val[0] : val;
      return `${firstKey}: ${msg}`;
    }
    return `Erreur ${err?.response?.status || 'inconnue'}.`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload: any = {
        first_name: form.first_name,
        last_name: form.last_name,
        maiden_name: form.maiden_name || undefined,
        gender: form.gender,
        birth_date: form.birth_date || null,
        death_date: form.death_date || null,
        birth_place: form.birth_place || undefined,
        death_place: form.death_place || undefined,
        biography: form.biography || undefined,
        is_living: form.is_living,
        parent_ids: form.parent_ids,
        spouse_ids: form.spouse_ids,
      };
      if (mode === 'create') {
        await onCreate({ ...payload, family_id: familyId });
      } else if (member) {
        await onSave(member.id, payload);
      }
      onClose();
    } catch (err: any) {
      console.error('[MemberFormModal] save error:', err);
      setError(extractError(err));
    } finally {
      setSaving(false);
    }
  };

  // Candidats : en édition, exclure soi-même ; en création, tous
  const candidates = mode === 'create'
    ? allMembers
    : allMembers.filter(m => m.id !== member?.id);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-50"
            onClick={() => !saving && onClose()}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={onClose}
          >
            <div
              className="bg-brand-dark border border-white/10 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-brand-dark border-b border-white/10 p-4 flex items-center justify-between z-10">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  {mode === 'create' ? (
                    <><UserPlus size={18} className="text-brand-yellow" /> Ajouter un membre</>
                  ) : (
                    <>Modifier {member?.first_name} {member?.last_name}</>
                  )}
                </h2>
                <button
                  onClick={() => !saving && onClose()}
                  className="text-gray-400 hover:text-white"
                  disabled={saving}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                {error && (
                  <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-lg flex items-start gap-2">
                    <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Prénom *</label>
                    <input
                      type="text" required value={form.first_name}
                      onChange={e => update('first_name', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Nom *</label>
                    <input
                      type="text" required value={form.last_name}
                      onChange={e => update('last_name', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-1">Genre *</label>
                  <div className="flex gap-2">
                    {(
                      [
                        ['M', 'Homme', 'bg-blue-500/20 text-blue-300 border-blue-400/40'],
                        ['F', 'Femme', 'bg-pink-500/20 text-pink-300 border-pink-400/40'],
                        ['O', 'Autre', 'bg-purple-500/20 text-purple-300 border-purple-400/40'],
                      ] as const
                    ).map(([v, label, cls]) => (
                      <button key={v} type="button" onClick={() => update('gender', v as Gender)}
                        className={`flex-1 py-2 rounded-lg border text-sm font-bold transition ${
                          form.gender === v ? cls : 'border-white/10 text-gray-400'
                        }`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Date de naissance</label>
                    <input type="date" value={form.birth_date}
                      onChange={e => update('birth_date', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Lieu de naissance</label>
                    <input type="text" value={form.birth_place}
                      onChange={e => update('birth_place', e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_living}
                    onChange={e => update('is_living', e.target.checked)}
                    className="accent-brand-yellow"
                  />
                  <span className="text-sm text-gray-300">Cette personne est vivante</span>
                </label>

                {!form.is_living && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Date de décès</label>
                      <input type="date" value={form.death_date}
                        onChange={e => update('death_date', e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Lieu de décès</label>
                      <input type="text" value={form.death_place}
                        onChange={e => update('death_place', e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs text-gray-400 block mb-1">Biographie</label>
                  <textarea rows={3} value={form.biography}
                    onChange={e => update('biography', e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow resize-none"
                  />
                </div>

                {candidates.length > 0 && (
                  <>
                    <div className="border-t border-white/10 pt-4">
                      <label className="text-sm text-white font-bold block mb-2 flex items-center gap-2">
                        <Users size={14} className="text-brand-yellow" /> Parents
                      </label>
                      <p className="text-xs text-gray-500 mb-2">
                        Cochez les parents de ce membre. Pour retirer un parent, décochez-le.
                      </p>
                      <div className="max-h-32 overflow-y-auto bg-black/30 rounded-lg p-2 space-y-1">
                        {candidates.map(c => (
                          <label key={c.id} className="flex items-center gap-2 cursor-pointer hover:bg-white/5 rounded p-1">
                            <input type="checkbox" checked={form.parent_ids.includes(c.id)}
                              onChange={() => toggleRelation('parent_ids', c.id)}
                              className="accent-brand-yellow"
                            />
                            <span className="text-sm text-gray-300">
                              {c.first_name} {c.last_name}
                            </span>
                            <span className="text-xs text-gray-500 ml-auto">G{c.generation}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-4">
                      <label className="text-sm text-white font-bold block mb-2 flex items-center gap-2">
                        <Heart size={14} className="text-pink-400" /> Conjoint(e)s
                      </label>
                      <p className="text-xs text-gray-500 mb-2">
                        Cochez les conjoint(e)s. Pour retirer, décochez.
                      </p>
                      <div className="max-h-32 overflow-y-auto bg-black/30 rounded-lg p-2 space-y-1">
                        {candidates.map(c => (
                          <label key={c.id} className="flex items-center gap-2 cursor-pointer hover:bg-white/5 rounded p-1">
                            <input type="checkbox" checked={form.spouse_ids.includes(c.id)}
                              onChange={() => toggleRelation('spouse_ids', c.id)}
                              className="accent-pink-400"
                            />
                            <span className="text-sm text-gray-300">
                              {c.first_name} {c.last_name}
                            </span>
                            <span className="text-xs text-gray-500 ml-auto">G{c.generation}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Info : pour modifier les enfants, éditer l'enfant */}
                {mode === 'edit' && member && member.children_ids.length > 0 && (
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-xs text-blue-300">
                    <p>
                      💡 Pour modifier les <strong>enfants</strong>, ouvrez la carte de
                      chaque enfant et modifiez ses parents.
                    </p>
                  </div>
                )}

                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <button type="button" onClick={onClose} disabled={saving}
                    className="flex-1 bg-white/10 hover:bg-white/20 text-white py-2.5 rounded-lg font-semibold transition disabled:opacity-50">
                    Annuler
                  </button>
                  <button type="submit" disabled={saving}
                    className="flex-1 bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-2.5 rounded-lg font-bold transition disabled:opacity-50 flex items-center justify-center gap-2">
                    {saving ? (
                      <><Loader size={16} className="animate-spin" /> Enregistrement…</>
                    ) : mode === 'create' ? (
                      <><UserPlus size={16} /> Créer</>
                    ) : (
                      <><Save size={16} /> Enregistrer</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}