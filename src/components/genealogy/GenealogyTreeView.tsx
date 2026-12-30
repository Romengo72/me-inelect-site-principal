// src/components/genealogy/GenealogyTreeView.tsx
// ⭐ v11 : + Ajouter membre + Supprimer membre + edit/create modal unifié
import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Users, Loader, AlertCircle, RotateCcw,
  TreePine, ClipboardList, Search, Share2, RefreshCw,
  Pencil, GitMerge, UserPlus, Trash2,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import FamilyTree3D from './FamilyTree3D';
import QcmForm from './QcmForm';
import MemberFormModal from './MemberFormModal';
import MergeModal from './MergeModal';
import IdentitySearchForm from './IdentitySearchForm';
import FamilyVisibilityToggle from './FamilyVisibilityToggle';
import type { FamilyMember, Family, TreeData, QcmSubmitResult } from '../../types/genealogy';

type Tab = 'tree' | 'qcm' | 'search' | 'sharing';

export default function GenealogyTreeView() {
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState<number | null>(null);
  const [tree, setTree] = useState<TreeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [recenterTrigger, setRecenterTrigger] = useState(0);
  const [treeVersion, setTreeVersion] = useState(0);
  const [tab, setTab] = useState<Tab>('tree');
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadFamilies = useCallback(() => {
    setLoading(true);
    apiClient
      .get('/api/genealogy/families/')
      .then(res => {
        const list: Family[] = res.data || [];
        setFamilies(list);
        if (list.length > 0) setSelectedFamilyId(list[0].id);
        else setLoading(false);
      })
      .catch(err => {
        setError(err?.response?.data?.error || 'Erreur de chargement.');
        setLoading(false);
      });
  }, []);

  useEffect(() => { loadFamilies(); }, [loadFamilies]);

  const loadTree = useCallback(
    async (options?: { switchToQcmIfEmpty?: boolean }) => {
      if (!selectedFamilyId) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiClient.get(`/api/genealogy/families/${selectedFamilyId}/tree/`);
        const membersCount = res.data?.members?.length ?? 0;
        setTree(res.data);
        setTreeVersion(v => v + 1);
        if (options?.switchToQcmIfEmpty !== false && membersCount === 0) {
          setTab('qcm');
        }
      } catch (err: any) {
        setError(err?.response?.data?.error || "Erreur de chargement de l'arbre.");
      } finally {
        setLoading(false);
      }
    },
    [selectedFamilyId],
  );

  useEffect(() => { loadTree(); }, [loadTree]);

  const handleQcmSuccess = useCallback(
    async (_result: QcmSubmitResult) => {
      setTab('tree');
      await loadTree({ switchToQcmIfEmpty: false });
      setTimeout(() => loadTree({ switchToQcmIfEmpty: false }), 500);
    },
    [loadTree],
  );

  const handleRefresh = useCallback(() => {
    loadTree({ switchToQcmIfEmpty: false });
  }, [loadTree]);

  // ⭐ CREATE — nouveau membre
  const handleCreateMember = useCallback(
    async (payload: Partial<FamilyMember> & { family_id?: number }) => {
      await apiClient.post('/api/genealogy/members/', payload);
      await loadTree({ switchToQcmIfEmpty: false });
    },
    [loadTree],
  );

  // ⭐ EDIT — sauvegarder
  const handleSaveMember = useCallback(
    async (id: number, payload: Partial<FamilyMember>) => {
      await apiClient.patch(`/api/genealogy/members/${id}/`, payload);
      await loadTree({ switchToQcmIfEmpty: false });
      setSelectedMember(null);
    },
    [loadTree],
  );

  // ⭐ DELETE — supprimer
  const handleDeleteMember = useCallback(async () => {
    if (!selectedMember) return;
    if (
      !window.confirm(
        `Supprimer définitivement ${selectedMember.first_name} ${selectedMember.last_name} ?\n\n` +
        `Cette action est irréversible. Toutes ses relations seront perdues.\n\n` +
        `Astuce : si c'est un doublon, utilisez plutôt "Fusionner".`,
      )
    ) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/api/genealogy/members/${selectedMember.id}/`);
      setSelectedMember(null);
      await loadTree({ switchToQcmIfEmpty: false });
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Erreur lors de la suppression.');
    } finally {
      setDeleting(false);
    }
  }, [selectedMember, loadTree]);

  const handleMerge = useCallback(
    async (sourceId: number, targetId: number) => {
      await apiClient.post('/api/genealogy/members/merge/', {
        source_id: sourceId, target_id: targetId,
      });
      setSelectedMember(null);
      await loadTree({ switchToQcmIfEmpty: false });
    },
    [loadTree],
  );

  if (loading && !tree) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <Loader className="animate-spin text-brand-yellow" size={40} />
      </div>
    );
  }

  if (error && !tree) {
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

  const membersCount = tree?.members?.length ?? 0;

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
            <h1 className="text-3xl font-black text-white">Mon Arbre Généalogique</h1>
            {tree && (
              <p className="text-gray-400 mt-1 text-sm">
                {tree.family.name} — {membersCount} membre{membersCount > 1 ? 's' : ''}
              </p>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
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
            {tab === 'tree' && selectedFamilyId && (
              <>
                <button
                  onClick={() => setCreateOpen(true)}
                  className="bg-brand-yellow hover:bg-yellow-400 text-brand-dark px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition"
                  title="Ajouter un nouveau membre"
                >
                  <UserPlus size={14} /> Ajouter
                </button>
                {membersCount > 0 && (
                  <>
                    <button
                      onClick={() => setRecenterTrigger(n => n + 1)}
                      className="bg-white/5 hover:bg-white/10 text-white px-3 py-2 rounded-lg flex items-center gap-2 text-sm"
                      title="Recentrer la caméra"
                    >
                      <RotateCcw size={14} /> Recentrer
                    </button>
                    <button
                      onClick={handleRefresh}
                      className="bg-white/5 hover:bg-white/10 text-white px-3 py-2 rounded-lg flex items-center gap-2 text-sm"
                      title="Recharger"
                    >
                      <RefreshCw size={14} />
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex gap-2 mb-6 border-b border-white/10 overflow-x-auto">
          <TabButton
            active={tab === 'tree'} onClick={() => setTab('tree')}
            icon={<TreePine size={16} />} label="Arbre 3D"
          />
          <TabButton
            active={tab === 'qcm'} onClick={() => setTab('qcm')}
            icon={<ClipboardList size={16} />} label="QCM"
            highlight={membersCount === 0 && tab !== 'qcm'}
          />
          <TabButton
            active={tab === 'search'} onClick={() => setTab('search')}
            icon={<Search size={16} />} label="Recherche IA"
          />
          <TabButton
            active={tab === 'sharing'} onClick={() => setTab('sharing')}
            icon={<Share2 size={16} />} label="Partage"
          />
        </div>

        {tab === 'tree' && (
          membersCount === 0 ? (
            <EmptyTreePrompt
              onGoToQcm={() => setTab('qcm')}
              onAddMember={() => setCreateOpen(true)}
            />
          ) : tree ? (
            <>
              <FamilyTree3D
                key={treeVersion}
                members={tree.members}
                selectedId={selectedMember?.id}
                onSelect={setSelectedMember}
                height={680}
                recenterTrigger={recenterTrigger}
              />
              <p className="text-center text-xs text-gray-500 mt-3">
                🖱️ Clic gauche : tourner • Molette : zoomer • Clic droit : déplacer
                • Clic sur une carte : détails, modifier, fusionner, supprimer
              </p>
            </>
          ) : null
        )}

        {tab === 'qcm' && (
          <QcmForm onSuccess={handleQcmSuccess} familyId={selectedFamilyId ?? undefined} />
        )}

        {tab === 'search' && selectedFamilyId && tree && (
          <IdentitySearchForm
            myFamilyId={selectedFamilyId}
            myMembers={tree.members.map(m => ({
              id: m.id, first_name: m.first_name, last_name: m.last_name,
            }))}
            onRefresh={handleRefresh}
          />
        )}

        {tab === 'sharing' && tree && (
          <div className="space-y-6">
            <FamilyVisibilityToggle family={tree.family} onUpdated={handleRefresh} />
          </div>
        )}
      </div>

      {selectedMember && !editOpen && !mergeOpen && (
        <MemberDetailPanel
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
          onEdit={() => setEditOpen(true)}
          onDelete={handleDeleteMember}
          onMerge={() => setMergeOpen(true)}
          deleting={deleting}
        />
      )}

      <MemberFormModal
        open={editOpen}
        mode="edit"
        member={selectedMember}
        familyId={selectedFamilyId || 0}
        allMembers={tree?.members ?? []}
        onClose={() => setEditOpen(false)}
        onSave={handleSaveMember}
        onCreate={handleCreateMember}
      />

      <MemberFormModal
        open={createOpen}
        mode="create"
        member={null}
        familyId={selectedFamilyId || 0}
        allMembers={tree?.members ?? []}
        onClose={() => setCreateOpen(false)}
        onSave={handleSaveMember}
        onCreate={handleCreateMember}
      />

      <MergeModal
        open={mergeOpen}
        source={selectedMember}
        allMembers={tree?.members ?? []}
        onClose={() => setMergeOpen(false)}
        onMerge={handleMerge}
      />
    </div>
  );
}

function TabButton({
  active, onClick, icon, label, disabled, hint, highlight,
}: {
  active: boolean; onClick: () => void; icon: React.ReactNode;
  label: string; disabled?: boolean; hint?: string; highlight?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-2 px-4 py-3 border-b-2 transition whitespace-nowrap ${
        active
          ? 'border-brand-yellow text-brand-yellow'
          : highlight
          ? 'border-brand-yellow/50 text-brand-yellow animate-pulse'
          : disabled
          ? 'border-transparent text-gray-600 cursor-not-allowed'
          : 'border-transparent text-gray-400 hover:text-white'
      }`}
      title={disabled ? `Disponible en ${hint}` : undefined}
    >
      {icon}
      <span className="font-semibold text-sm">{label}</span>
      {disabled && hint && (
        <span className="text-[10px] uppercase tracking-wider opacity-60">
          {hint}
        </span>
      )}
    </button>
  );
}

function EmptyTreePrompt({
  onGoToQcm, onAddMember,
}: {
  onGoToQcm: () => void;
  onAddMember: () => void;
}) {
  return (
    <div className="glass-card rounded-2xl p-12 text-center">
      <Users className="mx-auto text-gray-500 mb-4" size={48} />
      <h3 className="text-xl font-bold text-white mb-2">Arbre vide</h3>
      <p className="text-gray-400 mb-6">
        Deux options : répondez au QCM (recommandé) ou ajoutez un membre manuellement.
      </p>
      <div className="flex gap-2 justify-center flex-wrap">
        <button
          onClick={onGoToQcm}
          className="bg-brand-yellow hover:bg-yellow-400 text-brand-dark px-6 py-3 rounded-xl font-bold transition"
        >
          📋 Commencer le QCM
        </button>
        <button
          onClick={onAddMember}
          className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-xl font-bold transition"
        >
          + Ajouter manuellement
        </button>
      </div>
    </div>
  );
}

function MemberDetailPanel({
  member, onClose, onEdit, onDelete, onMerge, deleting,
}: {
  member: FamilyMember;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onMerge: () => void;
  deleting: boolean;
}) {
  return (
    <div
      className="fixed inset-0 bg-black/70 z-40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-brand-dark border border-white/10 rounded-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-bold text-lg">Détails</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl leading-none">
            ×
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex justify-center mb-4">
            {member.photo ? (
              <img src={member.photo} alt={member.first_name}
                className="w-24 h-24 rounded-full object-cover border-4 border-brand-yellow/40" />
            ) : (
              <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center text-white font-bold text-2xl">
                {member.first_name?.[0]}{member.last_name?.[0]}
              </div>
            )}
          </div>
          <h3 className="text-center text-xl font-black text-white">
            {member.first_name} {member.last_name}
          </h3>
          {member.maiden_name && (
            <p className="text-center text-sm text-gray-400">née {member.maiden_name}</p>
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
              <p className="text-xs text-gray-500 uppercase font-bold mb-1">Biographie</p>
              <p className="text-gray-300 text-sm">{member.biography}</p>
            </div>
          )}
          {(member.parent_ids.length > 0 || member.spouse_ids.length > 0 || member.children_ids.length > 0) && (
            <div className="border-t border-white/10 pt-3 space-y-1 text-xs text-gray-400">
              {member.parent_ids.length > 0 && <p>👨‍👩‍👦 {member.parent_ids.length} parent(s)</p>}
              {member.spouse_ids.length > 0 && <p>❤️ {member.spouse_ids.length} conjoint(e)(s)</p>}
              {member.children_ids.length > 0 && <p>👶 {member.children_ids.length} enfant(s)</p>}
            </div>
          )}

          <div className="border-t border-white/10 pt-4 mt-4 flex flex-col gap-2">
            <button onClick={onEdit}
              className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-2.5 rounded-lg font-bold transition flex items-center justify-center gap-2">
              <Pencil size={16} /> Modifier
            </button>
            <button onClick={onMerge}
              className="w-full bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 py-2.5 rounded-lg font-bold transition flex items-center justify-center gap-2">
              <GitMerge size={16} /> Fusionner avec un doublon
            </button>
            <button onClick={onDelete} disabled={deleting}
              className="w-full bg-red-500/20 hover:bg-red-500/30 text-red-400 py-2.5 rounded-lg font-bold transition flex items-center justify-center gap-2 disabled:opacity-50">
              {deleting ? (
                <><Loader size={16} className="animate-spin" /> Suppression…</>
              ) : (
                <><Trash2 size={16} /> Supprimer définitivement</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}