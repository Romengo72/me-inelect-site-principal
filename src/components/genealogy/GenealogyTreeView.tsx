// src/components/genealogy/GenealogyTreeView.tsx
// ⭐ v4 : vue 3D + sélecteur famille + panneau détail
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Users, Loader, AlertCircle, RotateCcw } from 'lucide-react';
import { apiClient } from '../../api/client';
import FamilyTree3D from './FamilyTree3D';
import type { FamilyMember, Family, TreeData } from '../../types/genealogy';

export default function GenealogyTreeView() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState<number | null>(null);
  const [tree, setTree] = useState<TreeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    setLoading(true);
    apiClient
      .get('/api/genealogy/families/')
      .then(res => {
        const list: Family[] = res.data || [];
        setFamilies(list);
        if (list.length > 0) {
          setSelectedFamilyId(list[0].id);
        } else {
          setLoading(false);
        }
      })
      .catch(err => {
        setError(err?.response?.data?.error || 'Erreur de chargement.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedFamilyId) return;
    setLoading(true);
    setError(null);
    apiClient
      .get(`/api/genealogy/families/${selectedFamilyId}/tree/`)
      .then(res => {
        setTree(res.data);
        setResetKey(k => k + 1);
      })
      .catch(err =>
        setError(err?.response?.data?.error || "Erreur de chargement de l'arbre."),
      )
      .finally(() => setLoading(false));
  }, [selectedFamilyId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <Loader className="animate-spin text-brand-yellow" size={40} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-brand-dark pt-24 pb-20 px-4">
        <div className="max-w-md mx-auto glass-card p-8 rounded-2xl text-center">
          <AlertCircle className="text-red-400 mx-auto mb-4" size={40} />
          <p className="text-red-300 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-brand-yellow text-brand-dark px-6 py-2 rounded-lg font-bold"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark pt-24 pb-20 px-4">
      <div className="max-w-7xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-brand-yellow mb-4 text-sm"
        >
          <ArrowLeft size={16} /> Retour à l'accueil
        </Link>

        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-black text-white">
              Mon Arbre Généalogique <span className="text-brand-yellow">3D</span>
            </h1>
            {tree && (
              <p className="text-gray-400 mt-1 text-sm">
                {tree.family.name} — {tree.members.length} membre
                {tree.members.length > 1 ? 's' : ''} • Glisser pour tourner, molette pour zoomer
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {families.length > 1 && (
              <select
                value={selectedFamilyId || ''}
                onChange={e => setSelectedFamilyId(Number(e.target.value))}
                className="bg-black/50 border border-white/10 rounded-lg px-4 py-2 text-white"
              >
                {families.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.member_count})
                  </option>
                ))}
              </select>
            )}
            {tree && tree.members.length > 0 && (
              <button
                onClick={() => setResetKey(k => k + 1)}
                className="bg-white/5 hover:bg-white/10 text-white px-3 py-2 rounded-lg flex items-center gap-2 text-sm"
                title="Recentrer la caméra"
              >
                <RotateCcw size={14} /> Recentrer
              </button>
            )}
          </div>
        </div>

        {tree && tree.members.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center">
            <Users className="mx-auto text-gray-500 mb-4" size={48} />
            <h3 className="text-xl font-bold text-white mb-2">Arbre vide</h3>
            <p className="text-gray-400 mb-2">
              Aucun membre dans cette famille.
            </p>
            <p className="text-gray-500 text-xs">
              Créez un membre via l'API ou Django admin :
              <code className="ml-1 text-brand-yellow">
                POST /api/genealogy/members/
              </code>
            </p>
          </div>
        ) : tree ? (
          <>
            <FamilyTree3D
              key={resetKey}
              members={tree.members}
              selectedId={selectedMember?.id}
              onSelect={setSelectedMember}
              height={680}
            />
            <p className="text-center text-xs text-gray-500 mt-3">
              🖱️ Clic gauche : tourner • Molette : zoomer • Clic droit : déplacer
              • Clic sur un nœud : détails
            </p>
          </>
        ) : null}
      </div>

      {selectedMember && (
        <MemberDetailPanel
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
        />
      )}
    </div>
  );
}

function MemberDetailPanel({
  member,
  onClose,
}: {
  member: FamilyMember;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-brand-dark border border-white/10 rounded-2xl w-full max-w-md p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-bold text-lg">Détails</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="space-y-3">
          <div className="flex justify-center mb-4">
            {member.photo ? (
              <img
                src={member.photo}
                alt={member.first_name}
                className="w-24 h-24 rounded-full object-cover border-4 border-brand-yellow/40"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center text-white font-bold text-2xl">
                {member.first_name?.[0]}
                {member.last_name?.[0]}
              </div>
            )}
          </div>
          <h3 className="text-center text-xl font-black text-white">
            {member.first_name} {member.last_name}
          </h3>
          {member.maiden_name && (
            <p className="text-center text-sm text-gray-400">
              née {member.maiden_name}
            </p>
          )}
          {member.birth_date && (
            <p className="text-gray-300 text-sm">
              <span className="text-gray-500">Naissance :</span>{' '}
              {new Date(member.birth_date).toLocaleDateString('fr-FR')}
              {member.birth_place && ` à ${member.birth_place}`}
            </p>
          )}
          {member.death_date && (
            <p className="text-gray-300 text-sm">
              <span className="text-gray-500">Décès :</span>{' '}
              {new Date(member.death_date).toLocaleDateString('fr-FR')}
              {member.death_place && ` à ${member.death_place}`}
            </p>
          )}
          {member.biography && (
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">
                Biographie
              </p>
              <p className="text-gray-300 text-sm">{member.biography}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}