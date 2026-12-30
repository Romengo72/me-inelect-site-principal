// src/components/genealogy/QcmForm.tsx
// ⭐ v3 : polygamie (multi-partenaires) + reconnaissance nuancée des enfants
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Users, Heart, ChevronLeft, ChevronRight, CheckCircle,
  Loader, AlertCircle, Sparkles, Plus, X, Baby, Crown,
} from 'lucide-react';
import { genealogyApi } from '../../api/genealogy';
import type {
  QcmData, QcmPerson, QcmPartner, QcmChild, QcmSubmitResult,
  MarriageType, RecognitionStatus,
} from '../../types/genealogy';

interface Props {
  onSuccess: (result: QcmSubmitResult) => void;
  familyId?: number;
}

const STEPS = [
  { id: 1, label: 'Vous', icon: User },
  { id: 2, label: 'Conjoint(e)s', icon: Heart },
  { id: 3, label: 'Enfants', icon: Baby },
  { id: 4, label: 'Parents', icon: Users },
  { id: 5, label: 'Grands-parents', icon: Crown },
  { id: 6, label: 'Arrière-GP', icon: Sparkles },
];

const MARRIAGE_TYPES: { value: MarriageType; label: string }[] = [
  { value: 'civil', label: 'Mariage civil' },
  { value: 'customary', label: 'Mariage coutumier' },
  { value: 'religious', label: 'Mariage religieux' },
  { value: 'cohabitation', label: 'Union libre' },
  { value: 'partner', label: 'Partenariat' },
];

const RECOGNITION_STATUSES: { value: RecognitionStatus; label: string }[] = [
  { value: 'recognized', label: 'Reconnu(e)' },
  { value: 'unrecognized', label: 'Non reconnu(e)' },
  { value: 'pending', label: 'En attente' },
  { value: 'contested', label: 'Contesté(e)' },
  { value: 'adopted', label: 'Adopté(e)' },
];

export default function QcmForm({ onSuccess, familyId }: Props) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<QcmData>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateSelf = (field: string, value: any) => {
    setData(d => ({ ...d, self: { ...(d.self || {}), [field]: value } }));
  };

  const updatePartners = (partners: QcmPartner[]) => {
    setData(d => ({ ...d, partners }));
  };

  const updateChildren = (children: QcmChild[]) => {
    setData(d => ({ ...d, children }));
  };

  const updateRel = (path: 'parents' | 'grandparents' | 'great_grandparents',
                     key: string, field: string, value: any) => {
    setData(d => ({
      ...d,
      [path]: {
        ...(d[path] || {}),
        [key]: { ...((d[path] as any)?.[key] || {}), [field]: value },
      },
    }));
  };

  const canNext = () => {
    if (step === 1) return !!data.self?.first_name && !!data.self?.last_name;
    return true;
  };

  const handleSubmit = async () => {
    if (!data.self?.first_name || !data.self?.last_name) {
      setError("Le prénom et le nom sont obligatoires.");
      setStep(1);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await genealogyApi.qcmSubmit(data, familyId);
      onSuccess(result);
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        "Erreur lors de la génération.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6 overflow-x-auto pb-2">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <div key={s.id} className="flex items-center">
              <div className={`flex items-center gap-1.5 px-2 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                active ? 'bg-brand-yellow text-brand-dark'
                : done ? 'bg-green-500/20 text-green-300'
                : 'bg-white/5 text-gray-500'
              }`}>
                {done ? <CheckCircle size={12} /> : <Icon size={12} />}
                <span className="hidden md:inline">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-4 h-0.5 mx-1 ${step > s.id ? 'bg-green-500/50' : 'bg-white/10'}`} />
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-lg mb-4 flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="glass-card rounded-2xl border border-white/10 p-6">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            {step === 1 && <StepSelf data={data.self || {}} update={updateSelf} />}
            {step === 2 && (
              <StepPartners
                data={data.partners || []}
                update={updatePartners}
                selfLastName={data.self?.last_name || ''}
                selfGender={data.self?.gender || 'O'}
              />
            )}
            {step === 3 && (
              <StepChildren
                data={data.children || []}
                update={updateChildren}
                selfLastName={data.self?.last_name || ''}
                partners={data.partners || []}
              />
            )}
            {step === 4 && (
              <StepParents data={data.parents || {}} update={(k, f, v) => updateRel('parents', k, f, v)} />
            )}
            {step === 5 && (
              <StepGrandparents data={data.grandparents || {}} update={(k, f, v) => updateRel('grandparents', k, f, v)} />
            )}
            {step === 6 && (
              <StepGreatGrandparents data={data.great_grandparents || {}} update={(k, f, v) => updateRel('great_grandparents', k, f, v)} />
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex justify-between mt-8 pt-4 border-t border-white/10">
          <button onClick={() => setStep(s => Math.max(1, s - 1))} disabled={step === 1}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white transition disabled:opacity-30">
            <ChevronLeft size={16} /> Précédent
          </button>
          {step < 6 ? (
            <button onClick={() => setStep(s => s + 1)} disabled={!canNext()}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold transition disabled:opacity-30">
              Suivant <ChevronRight size={16} />
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={submitting || !canNext()}
              className="flex items-center gap-2 px-6 py-2 rounded-lg bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold transition disabled:opacity-50">
              {submitting ? (
                <><Loader size={16} className="animate-spin" /> Génération…</>
              ) : (
                <><Sparkles size={16} /> Générer mon arbre</>
              )}
            </button>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-gray-500 mt-4">
        Les étapes 2 à 6 sont optionnelles — vous pourrez les compléter plus tard.
      </p>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// SHARED FIELDS
// ══════════════════════════════════════════════════════════════

function Field({ label, value, onChange, type = 'text', placeholder, required }: {
  label: string; value: string | number | undefined; onChange: (v: string) => void;
  type?: string; placeholder?: string; required?: boolean;
}) {
  return (
    <div>
      <label className="text-xs text-gray-400 block mb-1">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <input type={type} value={value ?? ''} onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow" />
    </div>
  );
}

function SelectField({ label, value, onChange, options }: {
  label: string; value: string | undefined; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label className="text-xs text-gray-400 block mb-1">{label}</label>
      <select value={value ?? ''} onChange={e => onChange(e.target.value)}
        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow">
        <option value="">— Sélectionner —</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function PersonBlock({ title, person, onField }: {
  title: string; person: QcmPerson; onField: (f: string, v: any) => void;
}) {
  return (
    <div className="bg-white/5 rounded-xl p-4 space-y-3">
      <h4 className="text-white font-bold text-sm">{title}</h4>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Prénom" value={person.first_name} onChange={v => onField('first_name', v)} />
        <Field label="Nom" value={person.last_name} onChange={v => onField('last_name', v)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Année de naissance" value={person.birth_year} onChange={v => onField('birth_year', v ? parseInt(v) : null)} type="number" />
        <Field label="Lieu de naissance" value={person.birth_place} onChange={v => onField('birth_place', v)} />
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// STEPS
// ══════════════════════════════════════════════════════════════

function StepSelf({ data, update }: { data: QcmPerson; update: (f: string, v: any) => void }) {
  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-4">Parlez-nous de vous</h3>
      <p className="text-gray-400 text-sm mb-4">
        Ces informations créent votre profil dans l'arbre.
      </p>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prénom" value={data.first_name} onChange={v => update('first_name', v)} required />
          <Field label="Nom" value={data.last_name} onChange={v => update('last_name', v)} required />
        </div>
        <SelectField label="Genre" value={data.gender} onChange={v => update('gender', v)}
          options={[
            { value: 'M', label: 'Homme' },
            { value: 'F', label: 'Femme' },
            { value: 'O', label: 'Autre' },
          ]} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date de naissance" value={data.birth_date} onChange={v => update('birth_date', v)} type="date" />
          <Field label="Lieu de naissance" value={data.birth_place} onChange={v => update('birth_place', v)} />
        </div>
      </div>
    </div>
  );
}

function StepPartners({ data, update, selfLastName, selfGender }: {
  data: QcmPartner[];
  update: (partners: QcmPartner[]) => void;
  selfLastName: string;
  selfGender: string;
}) {
  const defaultGender: 'M' | 'F' | 'O' =
    selfGender === 'M' ? 'F' : selfGender === 'F' ? 'M' : 'O';

  const addPartner = () => {
    update([
      ...data,
      {
        last_name: selfLastName,
        gender: defaultGender,
        marriage_type: 'civil',
        rank: data.length + 1,
        is_active: true,
        is_divorced: false,
      },
    ]);
  };

  const removePartner = (idx: number) => {
    update(data.filter((_, i) => i !== idx));
  };

  const updatePartner = (idx: number, field: string, value: any) => {
    update(data.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  };

  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-4">
        Vos conjoint(e)s / partenaires
      </h3>
      <p className="text-gray-400 text-sm mb-4">
        ⭐ Vous pouvez ajouter plusieurs conjoint(e)s (polygamie, unions successives).
        Chaque union a un type (coutumier, civil, religieux, union libre) et un rang
        (1ère épouse, 2ème, 3ème...).
      </p>

      {data.length === 0 && (
        <div className="text-center py-8 bg-white/5 rounded-xl mb-4">
          <Heart className="mx-auto text-gray-600 mb-2" size={32} />
          <p className="text-gray-500 text-sm">Aucun conjoint(e) ajouté.</p>
        </div>
      )}

      <div className="space-y-4">
        {data.map((partner, idx) => (
          <div key={idx} className="bg-white/5 rounded-xl p-4 relative">
            <button onClick={() => removePartner(idx)}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400 flex items-center justify-center transition"
              title="Supprimer">
              <X size={14} />
            </button>
            <h4 className="text-white font-bold text-sm mb-3 flex items-center gap-2">
              <Heart size={14} className="text-pink-400" />
              Conjoint(e) #{idx + 1}
              {partner.rank && <span className="text-xs text-gray-400">(rang {partner.rank})</span>}
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Prénom" value={partner.first_name} onChange={v => updatePartner(idx, 'first_name', v)} />
              <Field label="Nom" value={partner.last_name} onChange={v => updatePartner(idx, 'last_name', v)} />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <SelectField label="Genre" value={partner.gender} onChange={v => updatePartner(idx, 'gender', v)}
                options={[
                  { value: 'M', label: 'Homme' },
                  { value: 'F', label: 'Femme' },
                  { value: 'O', label: 'Autre' },
                ]} />
              <Field label="Année de naissance" value={partner.birth_year} onChange={v => updatePartner(idx, 'birth_year', v ? parseInt(v) : null)} type="number" />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <SelectField label="Type de mariage" value={partner.marriage_type} onChange={v => updatePartner(idx, 'marriage_type', v)}
                options={MARRIAGE_TYPES} />
              <Field label="Rang (polygamie)" value={partner.rank} onChange={v => updatePartner(idx, 'rank', v ? parseInt(v) : 1)} type="number" />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={partner.is_active ?? true} onChange={e => updatePartner(idx, 'is_active', e.target.checked)} className="accent-brand-yellow" />
                <span className="text-xs text-gray-300">Union active</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={partner.is_divorced ?? false} onChange={e => updatePartner(idx, 'is_divorced', e.target.checked)} className="accent-brand-yellow" />
                <span className="text-xs text-gray-300">Divorcé(e)</span>
              </label>
            </div>
          </div>
        ))}
      </div>

      <button onClick={addPartner}
        className="mt-4 w-full bg-pink-500/10 hover:bg-pink-500/20 text-pink-400 py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 border border-pink-500/30">
        <Plus size={16} /> Ajouter un(e) conjoint(e)
      </button>
    </div>
  );
}

function StepChildren({ data, update, selfLastName, partners }: {
  data: QcmChild[];
  update: (children: QcmChild[]) => void;
  selfLastName: string;
  partners: QcmPartner[];
}) {
  const addChild = () => {
    update([
      ...data,
      {
        last_name: selfLastName,
        gender: 'O',
        partner_index: partners.length > 0 ? 0 : undefined,
        recognition_status: 'recognized',
        is_adopted: false,
        is_disputed: false,
      },
    ]);
  };

  const removeChild = (idx: number) => {
    update(data.filter((_, i) => i !== idx));
  };

  const updateChild = (idx: number, field: string, value: any) => {
    update(data.map((c, i) => (i === idx ? { ...c, [field]: value } : c)));
  };

  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-4">Vos enfants</h3>
      <p className="text-gray-400 text-sm mb-4">
        ⭐ Pour chaque enfant : précisez le <strong>type de filiation</strong> (biologique,
        adopté, enfant du conjoint), le <strong>statut de reconnaissance</strong>
        (reconnu, non reconnu, en attente, contesté) et le <strong>conjoint parent</strong>
        (en cas de polygamie, précisez avec quel conjoint).
      </p>

      {data.length === 0 && (
        <div className="text-center py-8 bg-white/5 rounded-xl mb-4">
          <Baby className="mx-auto text-gray-600 mb-2" size={32} />
          <p className="text-gray-500 text-sm">Aucun enfant ajouté.</p>
        </div>
      )}

      <div className="space-y-4">
        {data.map((child, idx) => (
          <div key={idx} className="bg-white/5 rounded-xl p-4 relative">
            <button onClick={() => removeChild(idx)}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400 flex items-center justify-center transition"
              title="Supprimer">
              <X size={14} />
            </button>
            <h4 className="text-white font-bold text-sm mb-3 flex items-center gap-2">
              <Baby size={14} className="text-cyan-400" />
              Enfant #{idx + 1}
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Prénom" value={child.first_name} onChange={v => updateChild(idx, 'first_name', v)} />
              <Field label="Nom" value={child.last_name} onChange={v => updateChild(idx, 'last_name', v)} />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <SelectField label="Genre" value={child.gender} onChange={v => updateChild(idx, 'gender', v)}
                options={[
                  { value: 'M', label: 'Homme' },
                  { value: 'F', label: 'Femme' },
                  { value: 'O', label: 'Autre' },
                ]} />
              <Field label="Année de naissance" value={child.birth_year} onChange={v => updateChild(idx, 'birth_year', v ? parseInt(v) : null)} type="number" />
            </div>

            {partners.length > 0 && (
              <div className="mt-3">
                <SelectField label="Avec quel(le) conjoint(e) ?"
                  value={child.partner_index !== undefined ? child.partner_index.toString() : ''}
                  onChange={v => updateChild(idx, 'partner_index', v === '' ? undefined : parseInt(v))}
                  options={partners.map((p, i) => ({
                    value: i.toString(),
                    label: `#${i + 1} ${p.first_name || '?'} ${p.last_name || ''}${p.rank ? ` (rang ${p.rank})` : ''}`,
                  }))} />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mt-3">
              <SelectField label="Statut de reconnaissance" value={child.recognition_status}
                onChange={v => updateChild(idx, 'recognition_status', v)}
                options={RECOGNITION_STATUSES} />
              <SelectField label="Type de filiation" value={child.relation_type || 'biological'}
                onChange={v => updateChild(idx, 'relation_type', v)}
                options={[
                  { value: 'biological', label: 'Biologique' },
                  { value: 'adopted', label: 'Adopté(e)' },
                  { value: 'step', label: 'Enfant du conjoint' },
                  { value: 'foster', label: "Famille d'accueil" },
                  { value: 'unknown', label: 'Inconnue' },
                ]} />
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={child.is_adopted ?? false} onChange={e => updateChild(idx, 'is_adopted', e.target.checked)} className="accent-brand-yellow" />
                <span className="text-xs text-gray-300">Adopté(e) légalement</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={child.is_disputed ?? false} onChange={e => updateChild(idx, 'is_disputed', e.target.checked)} className="accent-brand-yellow" />
                <span className="text-xs text-red-400">⚖️ Contesté (héritage)</span>
              </label>
            </div>
          </div>
        ))}
      </div>

      <button onClick={addChild}
        className="mt-4 w-full bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 border border-cyan-500/30">
        <Plus size={16} /> Ajouter un enfant
      </button>
    </div>
  );
}

function StepParents({ data, update }: {
  data: { father?: QcmPerson; mother?: QcmPerson };
  update: (key: string, field: string, value: any) => void;
}) {
  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-4">Vos parents</h3>
      <p className="text-gray-400 text-sm mb-4">Optionnel — vous pouvez passer cette étape.</p>
      <div className="space-y-4">
        <PersonBlock title="👨 Père" person={data.father || {}} onField={(f, v) => update('father', f, v)} />
        <PersonBlock title="👩 Mère" person={data.mother || {}} onField={(f, v) => update('mother', f, v)} />
      </div>
    </div>
  );
}

function StepGrandparents({ data, update }: {
  data: {
    paternal_grandfather?: QcmPerson;
    paternal_grandmother?: QcmPerson;
    maternal_grandfather?: QcmPerson;
    maternal_grandmother?: QcmPerson;
  };
  update: (key: string, field: string, value: any) => void;
}) {
  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-4">Vos grands-parents</h3>
      <p className="text-gray-400 text-sm mb-4">Optionnel — vous pouvez passer cette étape.</p>
      <div className="grid md:grid-cols-2 gap-4">
        <PersonBlock title="👴 Grand-père paternel" person={data.paternal_grandfather || {}} onField={(f, v) => update('paternal_grandfather', f, v)} />
        <PersonBlock title="👵 Grand-mère paternelle" person={data.paternal_grandmother || {}} onField={(f, v) => update('paternal_grandmother', f, v)} />
        <PersonBlock title="👴 Grand-père maternel" person={data.maternal_grandfather || {}} onField={(f, v) => update('maternal_grandfather', f, v)} />
        <PersonBlock title="👵 Grand-mère maternelle" person={data.maternal_grandmother || {}} onField={(f, v) => update('maternal_grandmother', f, v)} />
      </div>
    </div>
  );
}

function StepGreatGrandparents({ data, update }: {
  data: Record<string, QcmPerson>;
  update: (key: string, field: string, value: any) => void;
}) {
  const slots = [
    { key: 'paternal_grandfather_father', label: '👨 Père du grand-père paternel' },
    { key: 'paternal_grandfather_mother', label: '👩 Mère du grand-père paternel' },
    { key: 'paternal_grandmother_father', label: '👨 Père de la grand-mère paternelle' },
    { key: 'paternal_grandmother_mother', label: '👩 Mère de la grand-mère paternelle' },
    { key: 'maternal_grandfather_father', label: '👨 Père du grand-père maternel' },
    { key: 'maternal_grandfather_mother', label: '👩 Mère du grand-père maternel' },
    { key: 'maternal_grandmother_father', label: '👨 Père de la grand-mère maternelle' },
    { key: 'maternal_grandmother_mother', label: '👩 Mère de la grand-mère maternelle' },
  ];
  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-4">Vos arrière-grands-parents</h3>
      <p className="text-gray-400 text-sm mb-4">
        Optionnel — remplissez ce que vous savez.
      </p>
      <div className="grid md:grid-cols-2 gap-4">
        {slots.map(s => (
          <PersonBlock key={s.key} title={s.label}
            person={data[s.key] || {}} onField={(f, v) => update(s.key, f, v)} />
        ))}
      </div>
    </div>
  );
}