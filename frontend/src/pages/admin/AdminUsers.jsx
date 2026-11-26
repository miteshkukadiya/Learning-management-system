import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiSearch, FiTrash2, FiEdit2, FiCheck, FiX, FiChevronLeft, FiChevronRight, FiUsers } from 'react-icons/fi';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { adminService } from '../../services/adminService';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../hooks/useAuth';
import { initials, formatDate } from '../../utils/formatters';

const ROLE_TABS = [
  { key: '', label: 'All' },
  { key: 'student', label: 'Students' },
  { key: 'instructor', label: 'Instructors' },
  { key: 'admin', label: 'Admins' },
];

const STATUS_VARIANT = { pending: 'gold', approved: 'success', rejected: 'danger' };

function EditUserModal({ user, currentUserId, onClose, onSaved }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role);
  const [saving, setSaving] = useState(false);
  const isSelf = user._id === currentUserId;

  const save = async () => {
    setSaving(true);
    try {
      const updated = await adminService.updateUser(user._id, { name, email, role });
      onSaved(updated);
      toast.success('User updated');
    } catch (err) {
      toast.error(err.message || 'Could not update user');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6">
        <h3 className="font-display text-lg font-bold text-ink-900">Edit user</h3>
        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-ink-900/60">Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-ink-900/15 px-3 py-2 text-sm outline-none focus:border-cobalt-500" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-ink-900/60">Email</span>
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-ink-900/15 px-3 py-2 text-sm outline-none focus:border-cobalt-500" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-ink-900/60">Role</span>
            <select
              value={role}
              disabled={isSelf}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-ink-900/15 px-3 py-2 text-sm outline-none focus:border-cobalt-500 disabled:bg-ink-900/5 disabled:text-ink-900/40"
            >
              <option value="student">Student</option>
              <option value="instructor">Instructor</option>
              <option value="admin">Admin</option>
            </select>
            {isSelf && <span className="mt-1 block text-xs text-ink-900/40">You can't change your own role.</span>}
          </label>
        </div>
        <div className="mt-5 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" loading={saving} onClick={save}>Save</Button>
        </div>
      </div>
    </div>
  );
}

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [role, setRole] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 400);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [editUser, setEditUser] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = () => {
    setLoading(true);
    adminService
      .getUsers({ role: role || undefined, search: search || undefined, page, limit: 10 })
      .then(setResult)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, [role, search, page]);

  const patchUser = (updated) => {
    setResult((r) => ({ ...r, items: r.items.map((u) => (u._id === updated._id ? updated : u)) }));
    setEditUser(null);
  };

  const setInstructorStatus = async (user, status) => {
    try {
      const updated = await adminService.updateInstructorStatus(user._id, status);
      patchUser(updated);
      toast.success(`Instructor ${status}`);
    } catch (err) {
      toast.error(err.message || 'Could not update status');
    }
  };

  const doDelete = async (user) => {
    try {
      await adminService.deleteUser(user._id);
      setResult((r) => ({ ...r, items: r.items.filter((u) => u._id !== user._id) }));
      toast.success('User deleted');
    } catch (err) {
      toast.error(err.message || 'Could not delete user');
    } finally {
      setConfirmDelete(null);
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Users</h1>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto">
          {ROLE_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => { setRole(t.key); setPage(1); }}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                role === t.key ? 'bg-cobalt-500 text-white' : 'bg-ink-900/5 text-ink-900/60 hover:bg-ink-900/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-900/35" size={15} />
          <input
            value={searchInput}
            onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
            placeholder="Search name or email..."
            className="rounded-xl border border-ink-900/12 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-cobalt-500"
          />
        </div>
      </div>

      <div className="mt-5">
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : result.items.length === 0 ? (
          <EmptyState icon={FiUsers} title="No users found" description="Try a different search or filter." />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-ink-900/8 bg-white">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-ink-900/8 text-left text-xs text-ink-900/45">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Joined</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((u) => (
                  <tr key={u._id} className="border-b border-ink-900/6 last:border-0">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cobalt-100 text-xs font-bold text-cobalt-600">
                          {initials(u.name)}
                        </span>
                        <div>
                          <p className="font-medium text-ink-900">{u.name}</p>
                          <p className="text-xs text-ink-900/45">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="neutral">{u.role}</Badge>
                        {u.role === 'instructor' && <Badge variant={STATUS_VARIANT[u.instructorStatus]}>{u.instructorStatus}</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-ink-900/60">{formatDate(u.createdAt)}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {u.role === 'instructor' && u.instructorStatus === 'pending' && (
                          <>
                            <button onClick={() => setInstructorStatus(u, 'approved')} title="Approve" aria-label="Approve instructor" className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-500 hover:bg-emerald-50">
                              <FiCheck size={15} />
                            </button>
                            <button onClick={() => setInstructorStatus(u, 'rejected')} title="Reject" aria-label="Reject instructor" className="flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50">
                              <FiX size={15} />
                            </button>
                          </>
                        )}
                        <button onClick={() => setEditUser(u)} aria-label="Edit user" className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-900/50 hover:bg-ink-900/5 hover:text-ink-900">
                          <FiEdit2 size={15} />
                        </button>
                        {u.role !== 'admin' && u._id !== currentUser?._id && (
                          <button onClick={() => setConfirmDelete(u)} aria-label="Delete user" className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-900/50 hover:bg-red-50 hover:text-red-500">
                            <FiTrash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {result.pages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page" disabled={page <= 1} className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-900/12 text-ink-900/60 disabled:opacity-30">
              <FiChevronLeft size={16} />
            </button>
            <span className="text-sm text-ink-900/60">Page {page} of {result.pages}</span>
            <button onClick={() => setPage((p) => Math.min(result.pages, p + 1))}
              aria-label="Next page" disabled={page >= result.pages} className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-900/12 text-ink-900/60 disabled:opacity-30">
              <FiChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {editUser && <EditUserModal user={editUser} currentUserId={currentUser?._id} onClose={() => setEditUser(null)} onSaved={patchUser} />}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6">
            <h3 className="font-display text-lg font-bold text-ink-900">Delete this user?</h3>
            <p className="mt-2 text-sm text-ink-900/55">"{confirmDelete.name}" will be permanently deleted.</p>
            <div className="mt-5 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setConfirmDelete(null)}>Cancel</Button>
              <Button variant="danger" className="flex-1" onClick={() => doDelete(confirmDelete)}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
