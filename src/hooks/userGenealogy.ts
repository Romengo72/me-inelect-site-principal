// src/hooks/useGenealogy.ts
import { useCallback, useEffect, useState } from 'react';
import { genealogyApi } from '../api/genealogy';
import type {
  FamilyMember,
  GenealogyAccess,
  GenealogyStats,
  CreateMemberPayload,
} from '../types/genealogy';

interface State {
  loading: boolean;
  error: string | null;
  access: GenealogyAccess | null;
  members: FamilyMember[];
  rootId: number | null;
  stats: GenealogyStats | null;
}

const INITIAL: State = {
  loading: true,
  error: null,
  access: null,
  members: [],
  rootId: null,
  stats: null,
};

export function useGenealogy() {
  const [state, setState] = useState<State>(INITIAL);

  const load = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const access = await genealogyApi.getAccess();
      if (!access.has_access) {
        setState({
          loading: false,
          error: null,
          access,
          members: [],
          rootId: null,
          stats: null,
        });
        return;
      }
      const [tree, stats] = await Promise.all([
        genealogyApi.getTree(),
        genealogyApi.getStats(),
      ]);
      setState({
        loading: false,
        error: null,
        access,
        members: tree.members,
        rootId: tree.root_id,
        stats,
      });
    } catch (err: any) {
      setState(s => ({
        ...s,
        loading: false,
        error:
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          err?.message ||
          'Erreur de chargement de votre arbre.',
      }));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const refresh = useCallback(() => load(), [load]);

  const createMember = useCallback(async (payload: CreateMemberPayload) => {
    const member = await genealogyApi.createMember(payload);
    setState(s => ({ ...s, members: [...s.members, member] }));
    // Refresh stats en arrière-plan
    genealogyApi.getStats().then(stats => setState(s => ({ ...s, stats }))).catch(() => {});
    return member;
  }, []);

  const updateMember = useCallback(
    async (id: number, payload: Partial<CreateMemberPayload>) => {
      const member = await genealogyApi.updateMember(id, payload);
      setState(s => ({
        ...s,
        members: s.members.map(m => (m.id === id ? member : m)),
      }));
      return member;
    },
    [],
  );

  const deleteMember = useCallback(async (id: number) => {
    await genealogyApi.deleteMember(id);
    setState(s => ({
      ...s,
      members: s.members.filter(m => m.id !== id),
    }));
    genealogyApi.getStats().then(stats => setState(s => ({ ...s, stats }))).catch(() => {});
  }, []);

  return {
    ...state,
    refresh,
    createMember,
    updateMember,
    deleteMember,
  };
}