// src/components/genealogy/QcmForm.tsx
// ⭐ v3 : 6 étapes — Self + Partner + Children + Parents + Grandparents + Great-grandparents
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Users, Heart, ChevronLeft, ChevronRight, CheckCircle,
  Loader, AlertCircle, Sparkles, Plus, X, Baby,
} from 'lucide-react';
import { genealogyApi } from '../../api/genealogy';
import type { QcmData, QcmPerson, QcmSubmitResult } from '../../types/genealogy';

interface Props {
  onSuccess: (result: QcmSubmitResult) => void;
  familyId?: number;
}

const STEPS = [
  { id: 1, label: 'Vous', icon: User },
  { id: 2, label: 'Conjoint(e)', icon: Heart },
  { id: 3, label: 'Enfants', icon: Baby },
  { id: 4, label: 'Parents', icon: Users },
  { id: 5, label: 'Grands-parents', icon: Heart },
  { id: 6, label: 'Arrière-GP', icon: Sparkles },
];

export default function QcmForm({ onSuccess, familyId }: Props) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<QcmData>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateSelf = (field: string, value: any) => {
    setData(d => ({ ...d, self: { ...(d.self || {}), [field]: value } }));
  };

  const updatePartner = (field: string, value: any) => {
    setData(d => ({ ...d, partner: { ...(d.partner || {}), [field]: value } }));
  };

  const updateChildren = (children: QcmPerson[]) => {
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
      console.log('[QcmForm] submit with familyId =', familyId);
      const result = await genealogyApi.qcmSubmit(data, familyId);
      console.log('[QcmForm] submit OK:', result);
      onSuccess(result);
    } catch (err: any) {
      console.error('[QcmForm] submit error:', err);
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
      {/* Progression */}
      <div className="flex items-center justify-between mb-6 overflow-x-auto pb-2">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <div key={s.id} className="flex items-center">
              <div
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                  active
                    ? 'bg-brand-yellow text-brand-dark'
                    : done
                    ? 'bg-green-500/20 text-green-300'
                    : 'bg-white/5 text-gray-500'
                }`}
              >
                {done ? <CheckCircle size={12} /> : <Icon size={12} />}
                <span className="hidden md:inline">{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={`w-4 h-0.5 mx-1 ${
                    step > s.id ? 'bg-green-500/50' : 'bg-white/10'
                  }`}
                />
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
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            {step === 1 && <StepSelf data={data.self || {}} update={updateSelf} />}
            {step === 2 && <StepPartner data={data.partner || {}} update={updatePartner} selfLastName={data.self?.last_name || ''} />}
            {step === 3 && <StepChildren data={data.children || []} update={updateChildren} selfLastName={data.self?.last_name || ''} />}
            {step === 4 && (
              <StepParents
                data={data.parents || {}}
                update={(k, f, v) => updateRel('parents', k, f, v)}
              />
            )}
            {step === 5 && (
              <StepGrandparents
                data={data.grandparents || {}}
                update={(k, f, v) => updateRel('grandparents', k, f, v)}
              />
            )}
            {step === 6 && (
              <StepGreatGrandparents
                data={data.great_grandparents || {}}
                update={(k, f, v) => updateRel('great_grandparents', k, f, v)}
              />
            )}
          </motion.div>
        </AnimatePresence>

        <div className="flex justify-between mt-8 pt-4 border-t border-white/10">
          <button
            onClick={() => setStep(s => Math.max(1, s - 1))}
            disabled={step === 1}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white transition disabled:opacity-30"
          >
            <ChevronLeft size={16} /> Précédent
          </button>

          {step < 6 ? (
            <button
              onClick={() => setStep(s => s + 1)}
              disabled={!canNext()}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold transition disabled:opacity-30"
            >
              Suivant <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting || !canNext()}
              className="flex items-center gap-2 px-6 py-2 rounded-lg bg-brand-yellow hover:bg-yellow-400 text-brand-dark font-bold transition disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader size={16} className="animate-spin" /> Génération…
                </>
              ) : (
                <>
                  <Sparkles size={16} /> Générer mon arbre
                </>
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
// COMPOSANTS DE CHAMP
// ══════════════════════════════════════════════════════════════

function Field({
  label, value, onChange, type = 'text', placeholder, required,
}: {
  label: string;
  value: string | number | undefined;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="text-xs text-gray-400 block mb-1">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <input
        type={type}
        value={value ?? ''}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
      />
    </div>
  );
}

function SelectField({
  label, value, onChange, options,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label className="text-xs text-gray-400 block mb-1">{label}</label>
      <select
        value={value ?? ''}
        onChange={e => onChange(e.target.value)}
        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow"
      >
        <option value="">— Sélectionner —</option>
        {options.map(o => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function PersonBlock({
  title, person, onField,
}: {
  title: string;
  person: QcmPerson;
  onField: (f: string, v: any) => void;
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
// ÉTAPES
// ══════════════════════════════════════════════════════════════

function StepSelf({ data, update }: { data: QcmPerson; update: (f: string, v: any) => void }) {
  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-4">Parlez-nous de vous</h3>
      <p className="text-gray-400 text-sm mb-4">
        Ces informations créent votre profil dans l'arbre. Vous pourrez les modifier ensuite.
      </p>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prénom" value={data.first_name} onChange={v => update('first_name', v)} required />
          <Field label="Nom" value={data.last_name} onChange={v => update('last_name', v)} required />
        </div>
        <SelectField
          label="Genre"
          value={data.gender}
          onChange={v => update('gender', v)}
          options={[
            { value: 'M', label: 'Homme' },
            { value: 'F', label: 'Femme' },
            { value: 'O', label: 'Autre' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date de naissance" value={data.birth_date} onChange={v => update('birth_date', v)} type="date" />
          <Field label="Lieu de naissance" value={data.birth_place} onChange={v => update('birth_place', v)} />
        </div>
      </div>
    </div>
  );
}

function StepPartner({
  data, update, selfLastName,
}: {
  data: QcmPerson;
  update: (f: string, v: any) => void;
  selfLastName: string;
}) {
  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-4">Votre conjoint(e) / partenaire</h3>
      <p className="text-gray-400 text-sm mb-4">
        Optionnel — la personne avec qui vous partagez votre vie.
      </p>
      <div className="bg-white/5 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Prénom"
            value={data.first_name}
            onChange={v => update('first_name', v)}
            placeholder="Marie"
          />
          <Field
            label="Nom"
            value={data.last_name}
            onChange={v => update('last_name', v)}
            placeholder={selfLastName || 'Dupont'}
          />
        </div>
        <SelectField
          label="Genre"
          value={data.gender}
          onChange={v => update('gender', v)}
          options={[
            { value: 'M', label: 'Homme' },
            { value: 'F', label: 'Femme' },
            { value: 'O', label: 'Autre' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Année de naissance"
            value={data.birth_year}
            onChange={v => update('birth_year', v ? parseInt(v) : null)}
            type="number"
          />
          <Field
            label="Lieu de naissance"
            value={data.birth_place}
            onChange={v => update('birth_place', v)}
          />
        </div>
      </div>
    </div>
  );
}

function StepChildren({
  data, update, selfLastName,
}: {
  data: QcmPerson[];
  update: (children: QcmPerson[]) => void;
  selfLastName: string;
}) {
  const addChild = () => {
    update([...data, { last_name: selfLastName }]);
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
        Optionnel — ajoutez vos enfants (fils, filles). Vous pourrez les modifier plus tard.
      </p>

      {data.length === 0 && (
        <div className="text-center py-8 bg-white/5 rounded-xl mb-4">
          <Baby className="mx-auto text-gray-600 mb-2" size={32} />
          <p className="text-gray-500 text-sm">Aucun enfant ajouté pour l'instant.</p>
        </div>
      )}

      <div className="space-y-4">
        {data.map((child, idx) => (
          <div key={idx} className="bg-white/5 rounded-xl p-4 relative">
            <button
              onClick={() => removeChild(idx)}
              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400 flex items-center justify-center transition"
              title="Supprimer"
            >
              <X size={14} />
            </button>
            <h4 className="text-white font-bold text-sm mb-3">
              Enfant {idx + 1}
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Prénom"
                value={child.first_name}
                onChange={v => updateChild(idx, 'first_name', v)}
              />
              <Field
                label="Nom"
                value={child.last_name}
                onChange={v => updateChild(idx, 'last_name', v)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <SelectField
                label="Genre"
                value={child.gender}
                onChange={v => updateChild(idx, 'gender', v)}
                options={[
                  { value: 'M', label: 'Homme' },
                  { value: 'F', label: 'Femme' },
                  { value: 'O', label: 'Autre' },
                ]}
              />
              <Field
                label="Année de naissance"
                value={child.birth_year}
                onChange={v => updateChild(idx, 'birth_year', v ? parseInt(v) : null)}
                type="number"
              />
            </div>
            <div className="mt-3">
              <Field
                label="Lieu de naissance"
                value={child.birth_place}
                onChange={v => updateChild(idx, 'birth_place', v)}
              />
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={addChild}
        className="mt-4 w-full bg-brand-yellow/10 hover:bg-brand-yellow/20 text-brand-yellow py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 border border-brand-yellow/30"
      >
        <Plus size={16} /> Ajouter un enfant
      </button>
    </div>
  );
}

function StepParents({
  data, update,
}: {
  data: { father?: QcmPerson; mother?: QcmPerson };
  update: (key: string, field: string, value: any) => void;
}) {
  return (
    <div>
      <h3 className="text-white font-bold text-lg mb-4">Vos parents</h3>
      <p className="text-gray-400 text-sm mb-4">Optionnel — vous pouvez passer cette étape.</p>
      <div className="space-y-4">
        <PersonBlock
          title="👨 Père"
          person={data.father || {}}
          onField={(f, v) => update('father', f, v)}
        />
        <PersonBlock
          title="👩 Mère"
          person={data.mother || {}}
          onField={(f, v) => update('mother', f, v)}
        />
      </div>
    </div>
  );
}

function StepGrandparents({
  data, update,
}: {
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

function StepGreatGrandparents({
  data, update,
}: {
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
        Optionnel — remplissez ce que vous savez. Ces informations enrichissent l'arbre.
      </p>
      <div className="grid md:grid-cols-2 gap-4">
        {slots.map(s => (
          <PersonBlock
            key={s.key}
            title={s.label}
            person={data[s.key] || {}}
            onField={(f, v) => update(s.key, f, v)}
          />
        ))}
      </div>
    </div>
  );
}