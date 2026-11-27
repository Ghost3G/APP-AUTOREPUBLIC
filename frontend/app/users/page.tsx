'use client';
import { apiFetch } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, socket } from '@/src/lib/authContext';
import { hasPermission } from '@/src/lib/auth';
import { useRoleLabel, useUi } from '@/src/lib/i18n/ui';
import { useSiteCatalog } from '@/src/lib/siteCatalog';
import DashboardShell from '@/components/dashboard/Shell';
import { Trash2, Edit2, Plus } from 'lucide-react';

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive';
  site?: string;
  site_affectation?: string;
  createdAt?: string;
}

export default function UsersPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { sites } = useSiteCatalog();
  const ui = useUi();
  const roleLabel = useRoleLabel();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [activeUsers, setActiveUsers] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'TECHNICIEN',
    site: 'garage_limete',
    status: 'active',
  });

  // Vérifier les permissions et écouter les statuts
  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.push('/auth/login');
      return;
    }

    const handleStatusUpdate = (emails: string[]) => {
      setActiveUsers(emails);
    };

    socket.on('agent:status_update', handleStatusUpdate);

    // Initial fetch of active users
    apiFetch('users/active')
      .then(res => res.json())
      .then(emails => setActiveUsers(emails))
      .catch(console.error);

    if (!hasPermission(user.role, 'create_user') && user.role !== 'ADMIN_SITE') {
      router.push('/dashboard');
      return;
    }

    fetchUsers();

    return () => {
      socket.off('agent:status_update', handleStatusUpdate);
    };
  }, [isAuthenticated, user, router]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const response = await apiFetch('users');

      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des utilisateurs:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const method = editingUser ? 'PUT' : 'POST';
      const response = await apiFetch(editingUser ? `users/${editingUser.id}` : 'users', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, site_affectation: formData.site }),
      });

      if (response.ok) {
        setShowModal(false);
        setEditingUser(null);
        resetForm();
        fetchUsers();
      }
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) return;

    try {
      const response = await apiFetch(`users/${userId}`, { method: 'DELETE' });

      if (response.ok) {
        fetchUsers();
      }
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
    }
  };

  const handleEditUser = (userItem: UserItem) => {
    setEditingUser(userItem);
    setFormData({
      name: userItem.name,
      email: userItem.email,
      password: '',
      role: userItem.role,
      site: userItem.site_affectation || userItem.site || 'garage_limete',
      status: userItem.status,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'TECHNICIEN',
      site: 'garage_limete',
      status: 'active',
    });
    setEditingUser(null);
  };

  const handleOpenCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  if (!isAuthenticated || isLoading) {
    return (
      <DashboardShell active="users">
        <div className="flex items-center justify-center h-96">
          <p className="text-brand-muted">{ui.loading}</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell active="users">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button
            onClick={handleOpenCreateModal}
            className="btn-primary inline-flex items-center gap-2 rounded-full"
          >
            <Plus className="h-4 w-4" />
            Créer utilisateur
          </button>
        </div>

        {/* Users Table */}
        <div className="rounded-3xl border border-brand-border bg-brand-surface overflow-hidden shadow-soft">
          <table className="w-full">
            <thead>
              <tr className="table-head border-b border-brand-border">
                <th className="px-6 py-4 text-left text-sm font-semibold text-brand-heading">{ui.user}</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-brand-heading">{ui.email}</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-brand-heading">{ui.role}</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-brand-heading">{ui.site}</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-brand-heading">{ui.status}</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-brand-heading">{ui.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {users.map((userItem) => (
                <tr key={userItem.id} className="table-row-hover transition">
                  <td className="px-6 py-4 text-sm font-medium text-brand-heading">
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--table-head)] text-xs font-bold text-brand-muted">
                          {userItem.name.charAt(0)}
                        </div>
                        {activeUsers.includes(userItem.email) && (
                          <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-brand-surface"></span>
                        )}
                      </div>
                      {userItem.name}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-brand-muted">{userItem.email}</td>
                  <td className="px-6 py-4">
                    <span className="inline-block rounded-full bg-[var(--table-head)] px-3 py-1 text-xs font-medium text-brand-muted">
                      {roleLabel(userItem.role)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-brand-muted">{sites.find((site) => site.id === (userItem.site_affectation || userItem.site))?.label || userItem.site_affectation || userItem.site || '-'}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                        userItem.status !== 'inactive'
                          ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400'
                          : 'bg-[var(--table-head)] text-brand-muted'
                      }`}
                    >
                      {userItem.status !== 'inactive' ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEditUser(userItem)}
                        className="rounded-lg p-2 text-brand-muted transition hover:bg-[var(--hover-subtle)] hover:text-brand-heading"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(userItem.id)}
                        className="p-2 text-brand-muted hover:text-red-600 hover:bg-red-500/10 rounded-lg transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
            <h2 className="text-2xl font-bold text-brand-heading mb-6">
              {editingUser ? 'Modifier utilisateur' : 'Créer utilisateur'}
            </h2>

            <form onSubmit={handleSaveUser} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-brand-muted mb-2">Nom complet</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="modal-input"
                  placeholder="John Doe"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-brand-muted mb-2">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="modal-input"
                  placeholder="john@autorepublic.com"
                  required
                />
              </div>

              {!editingUser && (
                <div>
                  <label className="block text-sm font-semibold text-brand-muted mb-2">Mot de passe temporaire</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="modal-input"
                    placeholder="••••••••"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-brand-muted mb-2">Rôle</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="modal-input"
                >
                  <option value="ADMIN">Administrateur de l'application</option>
                  <option value="ADMIN_SITE">Administrateur du site</option>
                  <option value="RESPONSABLE_GARAGE">Responsable Garage</option>
                  <option value="RESPONSABLE_SHOWROOM">Responsable Showroom</option>
                  <option value="RECEPTIONNISTE">Réceptionniste</option>
                  <option value="TECHNICIEN">Employé</option>
                  <option value="COMPTABLE">Comptable</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-brand-muted mb-2">Site</label>
                <select
                  value={formData.site}
                  onChange={(e) => setFormData({ ...formData, site: e.target.value })}
                  className="modal-input"
                >
                  {sites.map((site) => <option key={site.id} value={site.id}>{site.label}</option>)}
                  {formData.role === 'ADMIN' && <option value="Tous">Tous les sites</option>}
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="modal-btn-cancel"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-full bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-500 transition"
                >
                  {editingUser ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
