// src/pages/EmployeesManager.tsx
import { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { Plus, Briefcase } from 'lucide-react';

export default function EmployeesManager() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [positions, setPositions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [localPerms, setLocalPerms] = useState<any>({});

  const [form, setForm] = useState({
    username: '', email: '', full_name: '', phone: '',
    role: 'agent', position_id: '', password: '',
  });

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const [empResult, posResult] = await Promise.allSettled([
        apiClient.get('/api/comptes/employees/'),
        apiClient.get('/api/comptes/positions/'),
      ]);

      if (empResult.status === 'fulfilled') {
        setEmployees(empResult.value.data || []);
      } else {
        console.error('❌ Erreur /employees/ :', empResult.reason);
        setEmployees([]);
      }

      if (posResult.status === 'fulfilled') {
        setPositions(posResult.value.data || []);
      } else {
        console.error('❌ Erreur /positions/ :', posResult.reason);
        setPositions([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchEmployees(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form, position_id: form.position_id || null };
      const res = await apiClient.post('/api/comptes/employees/create/', payload);
      alert(`✅ Employé créé !\n\nUsername : ${res.data.username}\nMot de passe temporaire : ${res.data.password_temp}`);
      setShowCreate(false);
      setForm({ username: '', email: '', full_name: '', phone: '', role: 'agent', position_id: '', password: '' });
      fetchEmployees();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur lors de la création');
    }
  };

  const handleDelete = async (userId: number, username: string) => {
    if (!confirm(`Désactiver l'employé ${username} ?`)) return;
    try {
      await apiClient.delete(`/api/comptes/employees/${userId}/delete/`);
      fetchEmployees();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur');
    }
  };

  const openEditPerms = (emp: any) => {
    setEditing(emp);
    setLocalPerms(emp.permissions || {
      can_view_finances: false, can_manage_orders: false,
      can_manage_clients: false, can_manage_messages: false,
      can_manage_news: false, can_manage_ads: false,
      can_manage_ticker: false, can_manage_employees: false,
      can_access_chat: true, can_view_visitors: false,
    });
  };

  const savePerms = async () => {
    try {
      await apiClient.post('/api/comptes/update-employee-permissions/', {
        user_id: editing.id, permissions: localPerms,
      });
      setEditing(null);
      fetchEmployees();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Erreur');
    }
  };

  if (loading) return <p className="text-gray-400 text-sm">Chargement...</p>;

  const PERMISSIONS_LIST = [
    { key: 'can_view_finances', label: '📊 Voir les finances', desc: 'Revenus, statistiques' },
    { key: 'can_manage_orders', label: '🍽️ Gérer les commandes', desc: 'Commandes restaurant' },
    { key: 'can_manage_clients', label: '👥 Gérer les clients', desc: 'Catégories clients' },
    { key: 'can_manage_messages', label: '💬 Messages de contact', desc: 'Messages reçus' },
    { key: 'can_manage_news', label: '📰 Gérer les actualités', desc: 'Actualités des pôles' },
    { key: 'can_manage_ads', label: '📢 Gérer les publicités', desc: 'Zones publicitaires' },
    { key: 'can_manage_ticker', label: '📣 Gérer la bande annonce', desc: 'Ticker du site' },
    { key: 'can_manage_employees', label: '👔 Gérer les employés', desc: 'Ajouter/modifier employés' },
    { key: 'can_access_chat', label: '🔒 Accès chat interne', desc: 'Portail employés' },
    { key: 'can_view_visitors', label: '👁️ Voir visiteurs', desc: 'Statistiques de visite' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <div>
          <h2 className="text-xl font-bold text-white">Employés de la structure ({employees.length})</h2>
          <p className="text-xs text-gray-500 mt-1">💼 Agents, gestionnaires et administrateurs</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="bg-brand-yellow hover:bg-yellow-400 text-brand-dark px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2">
          <Plus size={16} /> Créer un employé
        </button>
      </div>

      {employees.length === 0 ? (
        <div className="bg-black/30 rounded-xl p-8 text-center text-gray-500">
          Aucun employé. Cliquez sur <strong className="text-brand-yellow">"+ Créer un employé"</strong> pour commencer.
        </div>
      ) : (
        <div className="space-y-3">
          {employees.map((emp) => (
            <div key={emp.id} className="bg-black/30 rounded-xl p-4">
              <div className="flex justify-between items-start gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-bold text-white">{emp.full_name}</span>
                    <span className="text-xs text-gray-500">@{emp.username}</span>
                    {emp.is_superuser ? (
                      <span className="text-xs bg-brand-red px-2 py-0.5 rounded-full">👑 Admin</span>
                    ) : emp.role === 'gestionnaire' ? (
                      <span className="text-xs bg-blue-600 px-2 py-0.5 rounded-full">💼 Gestionnaire</span>
                    ) : (
                      <span className="text-xs bg-gray-600 px-2 py-0.5 rounded-full">👤 Agent</span>
                    )}
                    {!emp.is_active && (
                      <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full">Désactivé</span>
                    )}
                  </div>
                  {emp.position && (
                    <div className="flex items-center gap-1.5 text-xs text-brand-yellow mb-1">
                      <Briefcase size={12} /> {emp.position.name}
                      {emp.position.service && <span className="text-gray-500">— {emp.position.service}</span>}
                    </div>
                  )}
                  <div className="text-xs text-gray-500">
                    {emp.email} {emp.phone && `• ${emp.phone}`}
                  </div>
                </div>
                {!emp.is_superuser && (
                  <div className="flex gap-2">
                    <button onClick={() => openEditPerms(emp)}
                      className="text-brand-yellow hover:text-yellow-400 text-xs font-semibold">
                      Permissions
                    </button>
                    {emp.is_active && (
                      <button onClick={() => handleDelete(emp.id, emp.username)}
                        className="text-red-400 hover:text-red-300 text-xs font-semibold">
                        Désactiver
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
             onClick={() => setShowCreate(false)}>
          <div className="glass-card rounded-2xl p-8 max-w-lg w-full border border-white/20 max-h-[90vh] overflow-y-auto"
               onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-xl font-bold text-white">Créer un employé</h3>
                <p className="text-gray-400 text-sm">Compte + poste + permissions</p>
              </div>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-white text-2xl">×</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-300 mb-1">Username *</label>
                  <input type="text" required value={form.username}
                    onChange={e => setForm({ ...form, username: e.target.value })}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-300 mb-1">Nom complet</label>
                  <input type="text" value={form.full_name}
                    onChange={e => setForm({ ...form, full_name: e.target.value })}
                    className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Email *</label>
                <input type="email" required value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm" />
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-1">Téléphone</label>
                <input type="tel" value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm" />
              </div>

              {/* ⭐ Poste */}
              <div>
                <label className="block text-sm text-gray-300 mb-1 flex items-center gap-2">
                  <Briefcase size={14} /> Poste dans la structure *
                </label>
                <select value={form.position_id}
                  onChange={e => setForm({ ...form, position_id: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm">
                  <option value="">— Sélectionner un poste —</option>
                  {positions.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}{p.service ? ` (${p.service})` : ''}
                    </option>
                  ))}
                </select>
                {positions.length === 0 && (
                  <p className="text-xs text-orange-400 mt-1">
                    ⚠️ Aucun poste. Exécutez le seed sur Render.
                  </p>
                )}
              </div>

              {form.position_id && (
                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                  <p className="text-xs text-blue-300 font-semibold mb-2">
                    Permissions par défaut de ce poste :
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(() => {
                      const pos = positions.find(p => p.id.toString() === form.position_id);
                      if (!pos) return null;
                      const enabled = PERMISSIONS_LIST.filter(pl => pos.permissions[pl.key]);
                      return enabled.map(pl => (
                        <span key={pl.key} className="text-xs bg-blue-500/20 text-blue-200 px-2 py-0.5 rounded">
                          {pl.label}
                        </span>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {/* ⭐ Type de compte — 3 options */}
              <div>
                <label className="block text-sm text-gray-300 mb-1">Type de compte *</label>
                <select value={form.role}
                  onChange={e => setForm({ ...form, role: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm">
                  <option value="agent">👤 Agent (sans responsabilité — chat uniquement)</option>
                  <option value="gestionnaire">💼 Employé (accès dashboard selon poste)</option>
                  <option value="admin">👑 Administrateur (superuser — accès total)</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  ℹ️ <strong>Agent</strong> = chat uniquement. <strong>Gestionnaire</strong> = dashboard selon poste. <strong>Admin</strong> = tout.
                </p>
              </div>

              <div>
                <label className="block text-sm text-gray-300 mb-1">Mot de passe temporaire</label>
                <input type="text" value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="Laisser vide pour génération automatique"
                  className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white text-sm" />
              </div>

              <button type="submit"
                className="w-full bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-3 rounded-lg font-bold">
                Créer l'employé
              </button>
            </form>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
             onClick={() => setEditing(null)}>
          <div className="glass-card rounded-2xl p-8 max-w-lg w-full border border-white/20 max-h-[90vh] overflow-y-auto"
               onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-xl font-bold text-white">Permissions de {editing.username}</h3>
                <p className="text-gray-400 text-sm">Fonctions autorisées dans le dashboard</p>
              </div>
              <button onClick={() => setEditing(null)} className="text-gray-400 hover:text-white text-2xl">×</button>
            </div>

            <div className="space-y-2 mb-6">
              {PERMISSIONS_LIST.map(p => (
                <label key={p.key}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-lg cursor-pointer hover:bg-white/10">
                  <div>
                    <div className="text-sm font-semibold text-white">{p.label}</div>
                    <div className="text-xs text-gray-500">{p.desc}</div>
                  </div>
                  <input type="checkbox" checked={!!localPerms[p.key]}
                    onChange={(e) => setLocalPerms({ ...localPerms, [p.key]: e.target.checked })}
                    className="w-5 h-5 accent-brand-yellow" />
                </label>
              ))}
            </div>

            <div className="flex gap-2">
              <button onClick={savePerms}
                className="flex-1 bg-brand-yellow hover:bg-yellow-400 text-brand-dark py-3 rounded-lg font-bold">
                Enregistrer
              </button>
              <button onClick={() => setEditing(null)}
                className="flex-1 bg-white/10 hover:bg-white/20 text-white py-3 rounded-lg font-bold">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}