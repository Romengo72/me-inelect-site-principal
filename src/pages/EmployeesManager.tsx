// src/pages/EmployeesManager.tsx
import { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { Plus, Edit2, Ban, CheckCircle, Trash2, Loader } from 'lucide-react';

interface Employee {
  id: number;
  username: string;
  email: string;
  full_name: string;
  phone: string;
  role: 'admin' | 'gestionnaire' | 'agent';
  is_active: boolean;
  is_superuser: boolean;
  position: { id: number; name: string; service: string } | null;
  permissions: any;
  created_at: string;
}

interface Position {
  id: number; name: string; service: string; description: string; order: number;
}

export default function EmployeesManager() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  const [createForm, setCreateForm] = useState({
    username: '', email: '', full_name: '', phone: '',
    role: 'agent', position_id: '', password: '',
  });

  const [editForm, setEditForm] = useState({
    username: '', email: '', full_name: '', phone: '',
    role: 'agent', position_id: '',
  });

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const [empRes, posRes] = await Promise.allSettled([
        apiClient.get('/api/comptes/employees/'),
        apiClient.get('/api/comptes/positions/'),
      ]);
      if (empRes.status === 'fulfilled') setEmployees(empRes.value.data || []);
      else setEmployees([]);
      if (posRes.status === 'fulfilled') setPositions(posRes.value.data || []);
      else setPositions([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchEmployees(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...createForm, position_id: createForm.position_id || null };
      const res = await apiClient.post('/api/comptes/employees/create/', payload);
      alert(`✅ Employé créé !\n\nUsername : ${res.data.username}\nMot de passe : ${res.data.password_temp}`);
      setShowCreate(false);
      setCreateForm({ username: '', email: '', full_name: '', phone: '', role: 'agent', position_id: '', password: '' });
      fetchEmployees();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur lors de la création');
    }
  };

  const openEdit = (emp: Employee) => {
    setEditing(emp);
    setEditForm({
      username: emp.username,
      email: emp.email,
      full_name: emp.full_name,
      phone: emp.phone || '',
      role: emp.role,
      position_id: emp.position?.id?.toString() || '',
    });
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(editing.id);
    try {
      await apiClient.post(`/api/comptes/employees/${editing.id}/update/`, {
        ...editForm,
        position_id: editForm.position_id || null,
      });
      setEditing(null);
      fetchEmployees();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur lors de la modification');
    } finally { setBusy(null); }
  };

  const handleToggleActive = async (emp: Employee) => {
    const action = emp.is_active ? 'suspendre' : 'réactiver';
    if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} ${emp.username} ?`)) return;
    setBusy(emp.id);
    try {
      await apiClient.post(`/api/comptes/employees/${emp.id}/toggle-active/`);
      fetchEmployees();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur');
    } finally { setBusy(null); }
  };

  const handleDelete = async (emp: Employee) => {
    if (!confirm(`Supprimer définitivement ${emp.username} ?\n\nCette action retire tous ses droits d'accès.`)) return;
    setBusy(emp.id);
    try {
      await apiClient.delete(`/api/comptes/employees/${emp.id}/delete/`);
      fetchEmployees();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur');
    } finally { setBusy(null); }
  };

  const roleBadge = (role: string) => {
    if (role === 'admin') return <span className="text-xs bg-brand-red px-2 py-0.5 rounded-full">👑 Admin</span>;
    if (role === 'gestionnaire') return <span className="text-xs bg-blue-600 px-2 py-0.5 rounded-full">💼 Gestionnaire</span>;
    return <span className="text-xs bg-slate-600 px-2 py-0.5 rounded-full">👤 Agent</span>;
  };

  if (loading) return <div className="text-gray-400 text-sm">Chargement...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h2 className="text-xl font-bold text-white">Employés ({employees.length})</h2>
        <button onClick={() => setShowCreate(true)}
          className="bg-brand-yellow hover:bg-yellow-400 text-brand-dark px-4 py-2 rounded-lg font-bold flex items-center gap-2">
          <Plus size={18} /> Créer un employé
        </button>
      </div>

      {/* Tableau */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase bg-white/5 text-gray-400">
            <tr>
              <th className="px-4 py-3 rounded-tl-lg">Employé</th>
              <th className="px-4 py-3">Rôle</th>
              <th className="px-4 py-3">Poste</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3 rounded-tr-lg text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((emp) => (
              <tr key={emp.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="px-4 py-3">
                  <div className="font-semibold text-white">{emp.full_name}</div>
                  <div className="text-xs text-gray-500">@{emp.username} · {emp.email}</div>
                </td>
                <td className="px-4 py-3">{roleBadge(emp.role)}</td>
                <td className="px-4 py-3 text-xs text-gray-300">
                  {emp.position ? (
                    <>
                      <div className="text-brand-yellow font-semibold">{emp.position.name}</div>
                      <div className="text-gray-500">{emp.position.service}</div>
                    </>
                  ) : '—'}
                </td>
                <td className="px-4 py-3">
                  {emp.is_active ? (
                    <span className="inline-flex items-center gap-1 text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
                      <CheckCircle size={12} /> Actif
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded-full">
                      <Ban size={12} /> Suspendu
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => openEdit(emp)} disabled={busy === emp.id}
                      title="Modifier"
                      className="p-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 disabled:opacity-50">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleToggleActive(emp)} disabled={busy === emp.id || emp.is_superuser}
                      title={emp.is_active ? 'Suspendre' : 'Réactiver'}
                      className={`p-2 rounded-lg disabled:opacity-50 ${
                        emp.is_active ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30' : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                      }`}>
                      {emp.is_active ? <Ban size={14} /> : <CheckCircle size={14} />}
                    </button>
                    <button onClick={() => handleDelete(emp)} disabled={busy === emp.id || emp.is_superuser}
                      title="Supprimer"
                      className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 disabled:opacity-50">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Création */}
      {showCreate && (
        <Modal onClose={() => setShowCreate(false)} title="Créer un employé">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nom d'utilisateur" value={createForm.username}
                onChange={(v) => setCreateForm({ ...createForm, username: v })} required />
              <Field label="Email" type="email" value={createForm.email}
                onChange={(v) => setCreateForm({ ...createForm, email: v })} required />
              <Field label="Nom complet" value={createForm.full_name}
                onChange={(v) => setCreateForm({ ...createForm, full_name: v })} />
              <Field label="Téléphone" value={createForm.phone}
                onChange={(v) => setCreateForm({ ...createForm, phone: v })} />
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Rôle</label>
                <select value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white">
                  <option value="agent">Agent</option>
                  <option value="gestionnaire">Gestionnaire</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Poste</label>
                <select value={createForm.position_id} onChange={(e) => setCreateForm({ ...createForm, position_id: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white">
                  <option value="">— Aucun —</option>
                  {positions.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.service})</option>
                  ))}
                </select>
              </div>
            </div>
            <Field label="Mot de passe (laisser vide → généré auto)" type="text" value={createForm.password}
              onChange={(v) => setCreateForm({ ...createForm, password: v })} />
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 bg-brand-yellow text-brand-dark py-3 rounded-lg font-bold">
                Créer
              </button>
              <button type="button" onClick={() => setShowCreate(false)}
                className="flex-1 bg-white/10 text-white py-3 rounded-lg font-bold">
                Annuler
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Édition */}
      {editing && (
        <Modal onClose={() => setEditing(null)} title={`Modifier ${editing.username}`}>
          <form onSubmit={handleEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nom d'utilisateur" value={editForm.username}
                onChange={(v) => setEditForm({ ...editForm, username: v })} required />
              <Field label="Email" type="email" value={editForm.email}
                onChange={(v) => setEditForm({ ...editForm, email: v })} required />
              <Field label="Nom complet" value={editForm.full_name}
                onChange={(v) => setEditForm({ ...editForm, full_name: v })} />
              <Field label="Téléphone" value={editForm.phone}
                onChange={(v) => setEditForm({ ...editForm, phone: v })} />
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Rôle</label>
                <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white">
                  <option value="agent">Agent</option>
                  <option value="gestionnaire">Gestionnaire</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">Poste</label>
                <select value={editForm.position_id} onChange={(e) => setEditForm({ ...editForm, position_id: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white">
                  <option value="">— Aucun —</option>
                  {positions.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.service})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="submit" disabled={busy === editing.id}
                className="flex-1 bg-brand-yellow text-brand-dark py-3 rounded-lg font-bold disabled:opacity-50">
                {busy === editing.id ? <Loader size={18} className="animate-spin mx-auto" /> : 'Enregistrer'}
              </button>
              <button type="button" onClick={() => setEditing(null)}
                className="flex-1 bg-white/10 text-white py-3 rounded-lg font-bold">
                Annuler
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// Composant modal générique
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="glass-card rounded-2xl p-6 max-w-2xl w-full border border-white/20 max-h-[90vh] overflow-y-auto"
           onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, required, type = 'text' }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  type?: string;
}) {
  return (
    <div>
      <label className="text-xs text-gray-400 mb-1 block">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)}
        required={required}
        className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-brand-yellow" />
    </div>
  );
}