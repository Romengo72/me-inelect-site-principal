// src/components/genealogy/MergeModal.tsx
// ⭐ Modal de fusion : choisir un membre cible pour fusionner
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, GitMerge, Loader, AlertCircle } from 'lucide-react';
import type { FamilyMember } from '../../types/genealogy';

interface Props {
  open: boolean;
  source: FamilyMember | null;
  allMembers: FamilyMember[];
  onClose: () => void;
  onMerge: (sourceId: number, targetId: number) => Promise<void>;
}

export default function MergeModal({ open, source, allMembers, onClose, onMerge }: Props) {
  const [targetId, setTargetId] = useState<number | null>(null);
  const [merging, setMerging] = useState(false);

  const candidates = allMembers.filter(m => m.id !== source?.id);

  const handleSubmit = async () => {
    if (!source || !targetId) return;
    const target = allMembers.find(m => m.id === targetId);
    if (!target) return;
    if (!window.confirm(
      `Fusionner ${source.first_name} ${source.last_name} dans ${target.first_name} ${target.last_name} ?\n\n` +
      `• Toutes les relations de ${source.first_name} seront transférées à ${target.first_name}\n` +
      `• ${source.first_name} sera supprimé de l'arbre\n\n` +
      `Cette action est irréversible.`,
    )) return;
    setMerging(true);
    try {
      await onMerge(source.id, targetId);
      onClose();
    } finally {
      setMerging(false);
    }
  };

  return (
    <AnimatePresence>
      {open && source && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={onClose}
          >
            <div
              className="bg-brand-dark border border-white/10 rounded-2xl w-full max-w-md p-6"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  <GitMerge size={18} className="text-brand-yellow" /> Fusionner
                </h2>
                <button onClick={onClose} className="text-gray-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>

              <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3 text-sm text-orange-300 mb-4 flex items-start gap-2">
                <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-1">
                    {source.first_name} {source.last_name}
                  </p>
                  <p className="text-xs">
                    Sera fusionné dans le membre choisi ci-dessous. Toutes ses relations
                    seront transférées.
                  </p>
                </div>
              </div>

              <div className="mb-4">
                <label className="text-xs text-gray-400 block mb-2">
                  Fusionner dans :
                </label>
                <div className="max-h-64 overflow-y-auto bg-black/30 rounded-lg p-2 space-y-1">
                  {candidates.length === 0 && (
                    <p className="text-gray-500 text-xs p-2">
                      Aucun autre membre dans la famille.
                    </p>
                  )}
                  {candidates.map(c => (
                    <label
                      key={c.id}
                      className={`flex items-center gap-2 cursor-pointer rounded p-2 transition ${
                        targetId === c.id ? 'bg-brand-yellow/20 border border-brand-yellow' : 'hover:bg-white/5'
                      }`}
                    >
                      <input
                        type="radio"
                        name="target"
                        checked={targetId === c.id}
                        onChange={() => setTargetId(c.id)}
                        className="accent-brand-yellow"
                      />
                      <span className="text-sm text-white flex-1">
                        {c.first_name} {c.last_name}
                      </span>
                      <span className="text-xs text-gray-500">
                        G{c.generation}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={onClose}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white py-2.5 rounded-lg font-semibold transition"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!targetId || merging}
                  className="flex-1 bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-2.5 rounded-lg font-bold transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {merging ? (
                    <><Loader size={16} className="animate-spin" /> Fusion…</>
                  ) : (
                    <><GitMerge size={16} /> Fusionner</>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}