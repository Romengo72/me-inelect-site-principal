// src/api/genealogy.ts
import { apiClient } from './client';
import type {
  FamilyMember, Family, FamilyMembership,
  GenealogyAccess, GenealogyStats,
  GenealogyTreePayload, CreateMemberPayload,
  QcmSubmission, QcmData, QcmSubmitResult,
  RelationshipResult,
  IdentitySearchResponse, MyContactRequestsResponse,
} from '../types/genealogy';

const BASE = '/api/genealogy';

export const genealogyApi = {
  // ─── Accès ─────────────────────────────────────────
  getAccess: () =>
    apiClient.get<GenealogyAccess>(`${BASE}/access/`).then(r => r.data),

  // ─── Arbre legacy ──────────────────────────────────
  getTree: () =>
    apiClient.get<GenealogyTreePayload>(`${BASE}/tree/`).then(r => r.data),

  getStats: () =>
    apiClient.get<GenealogyStats>(`${BASE}/stats/`).then(r => r.data),

  // ─── Familles ──────────────────────────────────────
  listFamilies: () =>
    apiClient.get<Family[]>(`${BASE}/families/`).then(r => r.data),

  createFamily: (name: string, description?: string) =>
    apiClient.post<Family>(`${BASE}/families/`, { name, description }).then(r => r.data),

  getFamilyTree: (familyId: number) =>
    apiClient.get(`${BASE}/families/${familyId}/tree/`).then(r => r.data),

  getFamilyStats: (familyId: number) =>
    apiClient.get(`${BASE}/families/${familyId}/stats/`).then(r => r.data),

  listFamilyUsers: (familyId: number) =>
    apiClient.get<FamilyMembership[]>(`${BASE}/families/${familyId}/users/`).then(r => r.data),

  inviteUser: (familyId: number, email: string, role: 'owner' | 'editor' | 'viewer' = 'editor') =>
    apiClient.post(`${BASE}/families/${familyId}/invite/`, { email, role }).then(r => r.data),

  // ─── Membres ───────────────────────────────────────
  createMember: (payload: CreateMemberPayload) =>
    apiClient.post<FamilyMember>(`${BASE}/members/`, payload).then(r => r.data),

  updateMember: (id: number, payload: Partial<CreateMemberPayload>) =>
    apiClient.patch<FamilyMember>(`${BASE}/members/${id}/`, payload).then(r => r.data),

  deleteMember: (id: number) =>
    apiClient.delete(`${BASE}/members/${id}/`).then(r => r.data),

  uploadPhoto: (id: number, file: File) => {
    const fd = new FormData();
    fd.append('photo', file);
    return apiClient
      .post<FamilyMember>(`${BASE}/members/${id}/photo/`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(r => r.data);
  },

  enrollBiometric: (id: number, blob: Blob) => {
    const fd = new FormData();
    fd.append('face', blob, 'face.jpg');
    return apiClient
      .post<FamilyMember>(`${BASE}/members/${id}/biometric/enroll/`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(r => r.data);
  },

  // ─── Recherche de parenté (BFS) ────────────────────
  getRelationship: (familyId: number, fromId: number, toId: number) =>
    apiClient
      .get<RelationshipResult>(`${BASE}/families/${familyId}/relationship/`, {
        params: { from: fromId, to: toId },
      })
      .then(r => r.data),

  // ─── QCM ───────────────────────────────────────────
  qcmCurrent: () =>
    apiClient.get<QcmSubmission>(`${BASE}/qcm/current/`).then(r => r.data),

  qcmSave: (submissionId: string, data: QcmData, currentLevel: number) =>
    apiClient
      .post<QcmSubmission>(`${BASE}/qcm/save/`, {
        submission_id: submissionId,
        data,
        current_level: currentLevel,
      })
      .then(r => r.data),

  qcmSubmit: (data: QcmData, familyId?: number) =>
    apiClient
      .post<QcmSubmitResult>(`${BASE}/qcm/submit/`, {
        data,
        ...(familyId ? { family_id: familyId } : {}),
      })
      .then(r => r.data),

  // ─── ⭐ Phase 5.3 — Recherche inter-familles + contact ────
  toggleFamilyPublic: (
    familyId: number,
    data: { is_public?: boolean; public_alias?: string; allow_contact?: boolean },
  ) =>
    apiClient.post(`${BASE}/families/${familyId}/toggle-public/`, data).then(r => r.data),

  searchIdentity: (query: {
    first_name?: string;
    last_name?: string;
    birth_year?: number;
    birth_place?: string;
    region?: string;
  }) =>
    apiClient
      .post<IdentitySearchResponse>(`${BASE}/search-identity/`, query)
      .then(r => r.data),

  sendContactRequest: (
    familyId: number,
    data: {
      target_family_id: number;
      message: string;
      matched_member_from?: number;
      matched_member_to?: number;
      match_score?: number;
    },
  ) =>
    apiClient
      .post(`${BASE}/families/${familyId}/contact-request/`, data)
      .then(r => r.data),

  myContactRequests: () =>
    apiClient
      .get<MyContactRequestsResponse>(`${BASE}/contact-requests/`)
      .then(r => r.data),

  respondContactRequest: (
    requestId: number,
    data: { action: 'accept' | 'decline'; response_message?: string },
  ) =>
    apiClient
      .post(`${BASE}/contact-requests/${requestId}/respond/`, data)
      .then(r => r.data),

  // ─── ⭐ Phase 5.4 — AI Research ────────────────────
  aiSourcesStatus: () =>
    apiClient.get('/api/genealogy/ai/sources/').then(r => r.data),

  startAIResearch: (familyId: number) =>
    apiClient
      .post(`/api/genealogy/families/${familyId}/ai-research/`)
      .then(r => r.data),

  getAIJobStatus: (familyId: number, jobId: number) =>
    apiClient
      .get(`/api/genealogy/families/${familyId}/ai-research/${jobId}/`)
      .then(r => r.data),

  listAIDiscoveries: (familyId: number, jobId?: number) =>
    apiClient
      .get(`/api/genealogy/families/${familyId}/ai-discoveries/`, {
        params: jobId ? { job_id: jobId } : {},
      })
      .then(r => r.data),
};

// Alias pour compat
export const familyApi = {
  list: genealogyApi.listFamilies,
  create: genealogyApi.createFamily,
  tree: genealogyApi.getFamilyTree,
  stats: genealogyApi.getFamilyStats,
  listUsers: genealogyApi.listFamilyUsers,
  invite: genealogyApi.inviteUser,
};