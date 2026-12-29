// src/types/genealogy.ts
export type Gender = 'M' | 'F' | 'O';

export interface FamilyMember {
  id: number;
  family_id: number;
  first_name: string;
  last_name: string;
  maiden_name?: string | null;
  gender: Gender;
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
  created_at?: string;
  updated_at?: string;
}

export type FamilyRole = 'owner' | 'editor' | 'viewer';

export interface Family {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  created_by_username?: string;
  created_at?: string;
  updated_at?: string;
  member_count: number;
  my_role: FamilyRole;
}

export interface FamilyMembership {
  id: number;
  user_id: number;
  username: string;
  email: string;
  full_name: string;
  role: FamilyRole;
  joined_at: string;
}

export interface TreeData {
  family: Family;
  members: FamilyMember[];
  root_id: number | null;
}

export interface GenealogyTreePayload {
  members: FamilyMember[];
  root_id: number | null;
}

export interface GenealogyAccess {
  has_access: boolean;
  paid: boolean;
  payment_date?: string | null;
}

export interface GenealogyStats {
  total_members: number;
  generations: number;
  living_members: number;
  males: number;
  females: number;
  photos_count: number;
  users_count?: number;
}

export interface CreateMemberPayload {
  first_name: string;
  last_name: string;
  maiden_name?: string;
  gender: Gender;
  birth_date?: string;
  death_date?: string;
  birth_place?: string;
  death_place?: string;
  biography?: string;
  is_living: boolean;
  parent_ids?: number[];
  spouse_ids?: number[];
}

export interface RelationshipPathNode {
  id: number;
  name: string;
  relation_from_previous?: 'parent' | 'child' | 'spouse';
}

export interface RelationshipResult {
  found: boolean;
  degree?: number;
  label?: string;
  path?: RelationshipPathNode[];
  common_ancestor?: {
    id: number;
    name: string;
    distance_a: number;
    distance_b: number;
  } | null;
  message?: string;
}

// ⭐ NOUVEAU — QCM (Phase 5.1)
export interface QcmPerson {
  first_name?: string;
  last_name?: string;
  maiden_name?: string;
  gender?: Gender;
  birth_date?: string;
  birth_year?: number;
  birth_place?: string;
  is_living?: boolean;
}

export interface QcmData {
  self?: QcmPerson;
  partner?: QcmPerson;        // ⭐ NEW
  children?: QcmPerson[];      // ⭐ NEW
  parents?: {
    father?: QcmPerson;
    mother?: QcmPerson;
  };
  grandparents?: {
    paternal_grandfather?: QcmPerson;
    paternal_grandmother?: QcmPerson;
    maternal_grandfather?: QcmPerson;
    maternal_grandmother?: QcmPerson;
  };
  great_grandparents?: {
    paternal_grandfather_father?: QcmPerson;
    paternal_grandfather_mother?: QcmPerson;
    paternal_grandmother_father?: QcmPerson;
    paternal_grandmother_mother?: QcmPerson;
    maternal_grandfather_father?: QcmPerson;
    maternal_grandfather_mother?: QcmPerson;
    maternal_grandmother_father?: QcmPerson;
    maternal_grandmother_mother?: QcmPerson;
  };
}

export interface QcmSubmission {
  id: number;
  submission_id: string;
  current_level: number;
  status: 'draft' | 'submitted' | 'generated';
  data: QcmData;
  generated_at?: string | null;
  generated_member_ids: number[];
  created_at: string;
  updated_at: string;
}

export interface QcmSubmitResult {
  submission_id: string;
  family_id: number;
  created_count: number;
  created_member_ids: number[];
  message: string;
}
