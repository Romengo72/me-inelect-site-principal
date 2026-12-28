// src/components/genealogy/GenealogyTreeView.tsx
// ⭐ v3 : vue arbre 2D auto-suffisante (aucune dépendance externe)
import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Users, Loader, AlertCircle } from 'lucide-react';
import { apiClient } from '../../api/client';

interface FamilyMember {
  id: number;
  family_id: number;
  first_name: string;
  last_name: string;
  maiden_name?: string | null;
  gender: 'M' | 'F' | 'O';
  birth_date?: string | null;
  death_date?: string | null;
  birth_place?: string | null;
  death_place?: string | null;
  photo?: string | null;
  biography?: string | null;
  is_living: boolean;
  generation: number;
  parent_ids: number[];
  spouse_ids: number[];
  children_ids: number[];
  biometric_enrolled: boolean;
}

interface Family {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  member_count: number;
  my_role: 'owner' | 'editor' | 'viewer';
}

interface TreeData {
  family: Family;
  members: FamilyMember[];
  root_id: number | null;
}

export default function GenealogyTreeView() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState<number | null>(null);
  const [tree, setTree] = useState<TreeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);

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
        setError(err?.response?.data?.error || 'Erreur de chargement des familles.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedFamilyId) return;
    setLoading(true);
    setError(null);
    apiClient
      .get(`/api/genealogy/families/${selectedFamilyId}/tree/`)
      .then(res => setTree(res.data))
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
              Mon Arbre Généalogique
            </h1>
            {tree && (
              <p className="text-gray-400 mt-1 text-sm">
                {tree.family.name} — {tree.members.length} membre
                {tree.members.length > 1 ? 's' : ''}
              </p>
            )}
          </div>
          {families.length > 1 && (
            <select
              value={selectedFamilyId || ''}
              onChange={e => setSelectedFamilyId(Number(e.target.value))}
              className="bg-black/50 border border-white/10 rounded-lg px-4 py-2 text-white"
            >
              {families.map(f => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.member_count} membres)
                </option>
              ))}
            </select>
          )}
        </div>

        {tree && tree.members.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center">
            <Users className="mx-auto text-gray-500 mb-4" size={48} />
            <h3 className="text-xl font-bold text-white mb-2">Arbre vide</h3>
            <p className="text-gray-400">
              Aucun membre dans cette famille pour l'instant.
            </p>
          </div>
        ) : tree ? (
          <div className="glass-card rounded-2xl p-6 overflow-x-auto">
            <FamilyTree
              members={tree.members}
              rootId={tree.root_id}
              onSelect={setSelectedMember}
              selectedId={selectedMember?.id}
            />
          </div>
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

function FamilyTree({
  members,
  rootId,
  onSelect,
  selectedId,
}: {
  members: FamilyMember[];
  rootId: number | null;
  onSelect: (m: FamilyMember) => void;
  selectedId?: number;
}) {
  const roots = useMemo(() => {
    const byId = new Map(members.map(m => [m.id, m]));
    const visited = new Set<number>();
    const roots: FamilyMember[] = [];

    if (rootId) {
      const r = byId.get(rootId);
      if (r) {
        roots.push(r);
        visited.add(r.id);
      }
    }
    members.forEach(m => {
      if (!visited.has(m.id) && m.parent_ids.length === 0) {
        roots.push(m);
        visited.add(m.id);
      }
    });
    members.forEach(m => {
      if (!visited.has(m.id)) {
        const hasParentInTree = m.parent_ids.some(pid => byId.has(pid));
        if (!hasParentInTree) {
          roots.push(m);
          visited.add(m.id);
        }
      }
    });
    members.forEach(m => {
      if (!visited.has(m.id)) {
        roots.push(m);
        visited.add(m.id);
      }
    });
    return roots;
  }, [members, rootId]);

  return (
    <div className="flex flex-col items-center gap-8 min-w-max">
      {roots.map(r => (
        <TreeNode
          key={r.id}
          member={r}
          members={members}
          onSelect={onSelect}
          selectedId={selectedId}
        />
      ))}
    </div>
  );
}

function TreeNode({
  member,
  members,
  onSelect,
  selectedId,
}: {
  member: FamilyMember;
  members: FamilyMember[];
  onSelect: (m: FamilyMember) => void;
  selectedId?: number;
}) {
  const byId = useMemo(() => new Map(members.map(m => [m.id, m])), [members]);

  const children = member.children_ids
    .map(id => byId.get(id))
    .filter(
      (c): c is FamilyMember =>
        !!c && (c.parent_ids.length === 0 || c.parent_ids[0] === member.id),
    );

  const spouses = member.spouse_ids
    .map(id => byId.get(id))
    .filter((s): s is FamilyMember => !!s);

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center gap-2 flex-wrap justify-center">
        <MemberNode
          member={member}
          onClick={onSelect}
          selected={selectedId === member.id}
        />
        {spouses.length > 0 && (
          <>
            <div className="w-4 h-0.5 bg-pink-400/60 rounded" />
            {spouses.map(s => (
              <MemberNode
                key={s.id}
                member={s}
                onClick={onSelect}
                selected={selectedId === s.id}
              />
            ))}
          </>
        )}
      </div>

      {children.length > 0 && (
        <>
          <div className="w-0.5 h-8 bg-white/30" />
          <div className="flex gap-6 items-start flex-wrap justify-center">
            {children.map(c => (
              <TreeNode
                key={c.id}
                member={c}
                members={members}
                onSelect={onSelect}
                selectedId={selectedId}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function MemberNode({
  member,
  onClick,
  selected,
}: {
  member: FamilyMember;
  onClick: (m: FamilyMember) => void;
  selected?: boolean;
}) {
  const initials = `${member.first_name?.[0] ?? ''}${member.last_name?.[0] ?? ''}`.toUpperCase();
  const birthYear = member.birth_date
    ? new Date(member.birth_date).getFullYear()
    : null;
  const lifespan = birthYear
    ? member.death_date
      ? `${birthYear}–${new Date(member.death_date).getFullYear()}`
      : `né(e) ${birthYear}`
    : null;

  const genderBorder =
    member.gender === 'M'
      ? 'border-blue-400/40'
      : member.gender === 'F'
      ? 'border-pink-400/40'
      : 'border-purple-400/40';

  return (
    <button
      onClick={() => onClick(member)}
      className={`w-44 rounded-2xl border backdrop-blur-sm p-3 text-left transition-all hover:scale-105 ${
        selected
          ? 'bg-brand-yellow/20 border-brand-yellow shadow-lg'
          : `bg-white/5 ${genderBorder}`
      }`}
    >
      <div className="flex items-center gap-3">
        {member.photo ? (
          <img
            src={member.photo}
            alt={member.first_name}
            className="w-12 h-12 rounded-full object-cover border-2 border-white/20 flex-shrink-0"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white font-bold flex-shrink-0">
            {initials || '?'}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-white font-bold text-sm truncate">
            {member.first_name} {member.last_name}
          </p>
          {lifespan && <p className="text-gray-300 text-xs">{lifespan}</p>}
        </div>
      </div>
      {member.biometric_enrolled && (
        <div className="mt-2 text-right">
          <span className="text-green-400 text-xs">● biométrie</span>
        </div>
      )}
    </button>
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