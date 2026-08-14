import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Search, ToggleLeft, ToggleRight, Trash2, Users, Filter, Edit, X, ChevronDown, Shield } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import Dialog from '../../components/common/Dialog';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Pagination from '../../components/common/Pagination';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import * as adminApi from '../../api/admin';
import { extractArray, extractObject, extractMeta } from '../../utils/extract';

const ROLE_STYLES = {
  student: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  mentor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  admin: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
};

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(null);
  const roleDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(e.target)) {
        setRoleDropdownOpen(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-users', search, page, roleFilter],
    queryFn: () =>
      adminApi.listUsers({
        search: search || undefined,
        role: roleFilter || undefined,
        page,
        per_page: 12,
      }),
  });

  const users = extractArray(data);
  const meta = extractMeta(data);

  const toggleMutation = useMutation({
    mutationFn: (id) => adminApi.toggleUserStatus(id, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User status updated');
      setConfirmAction(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => adminApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User deleted');
      setConfirmAction(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to delete'),
  });

  const editMutation = useMutation({
    mutationFn: ({ id, data }) => adminApi.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User updated');
      setEditingUser(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to update'),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }) => adminApi.updateUserRole(id, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Role updated successfully');
      setRoleDropdownOpen(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to update role'),
  });

  const startEditing = (user) => {
    setEditingUser(user);
    setEditName(user.name);
    setEditRole(user.role);
  };

  const saveEdit = () => {
    editMutation.mutate({ id: editingUser.id, data: { name: editName, role: editRole } });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Manage Users" description="View and manage all platform users" />

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-10 pr-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
            />
          </div>
        </div>
        <div className="flex gap-2">
          {['', 'student', 'mentor', 'admin'].map((r) => (
            <button
              key={r}
              onClick={() => { setRoleFilter(r); setPage(1); }}
              className={`px-3 py-2 text-xs font-medium rounded-xl transition-all cursor-pointer ${
                roleFilter === r
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 ring-1 ring-gray-200 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              {r === 'student' ? 'Students' : r === 'mentor' ? 'Mentors' : r === 'admin' ? 'Admins' : 'All Users'}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={8} />
      ) : error ? (
        <ErrorState message="Failed to load users" />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" message="No users match your search criteria" icon={Users} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {users.map((u) => (
              <div
                key={u.id}
                className="group relative rounded-xl bg-white dark:bg-gray-800 p-5 shadow-sm ring-1 ring-gray-900/5 transition-all hover:shadow-md"
              >
                {/* Top colored bar */}
                <div className={`absolute inset-x-0 top-0 h-1 rounded-t-xl ${
                  u.is_active ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : 'bg-gradient-to-r from-gray-300 to-gray-400'
                }`} />

                <div className="flex items-start gap-4">
                  <Avatar name={u.name} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{u.name}</h3>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${ROLE_STYLES[u.role]}`}>
                        {u.role}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500 truncate">{u.email}</p>

                    {/* Status indicator */}
                    <div className="mt-3 flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        u.is_active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                      }`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${u.is_active ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="mt-4 flex items-center gap-2 border-t border-gray-100 dark:border-gray-700 pt-3">
                  <div className="relative" ref={roleDropdownOpen === u.id ? roleDropdownRef : undefined}>
                    <button
                      onClick={() => setRoleDropdownOpen(roleDropdownOpen === u.id ? null : u.id)}
                      className="flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-900/20 dark:text-violet-400 dark:hover:bg-violet-900/40 transition-all cursor-pointer"
                    >
                      <Shield className="h-3.5 w-3.5" />
                      Role
                      <ChevronDown className="h-3 w-3" />
                    </button>
                    {roleDropdownOpen === u.id && (
                      <div className="absolute z-50 mt-1 w-36 rounded-xl bg-white dark:bg-gray-800 shadow-lg ring-1 ring-gray-900/10 py-1">
                        {['student', 'mentor', 'admin'].map((role) => (
                          <button
                            key={role}
                            onClick={() => roleMutation.mutate({ id: u.id, role })}
                            disabled={u.role === role || roleMutation.isPending}
                            className={`w-full text-left px-4 py-2 text-sm capitalize transition-colors ${
                              u.role === role
                                ? 'bg-gray-50 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer'
                            }`}
                          >
                            {role} {u.role === role && '✓'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => startEditing(u)}
                    className="flex items-center justify-center rounded-lg px-3 py-2 text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:hover:bg-blue-900/40 transition-all cursor-pointer"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => { setSelectedUser(u); setConfirmAction('toggle'); }}
                    className={`flex-1 flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-all cursor-pointer ${
                      u.is_active
                        ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:hover:bg-amber-900/40'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:hover:bg-emerald-900/40'
                    }`}
                  >
                    {u.is_active ? <ToggleLeft className="h-3.5 w-3.5" /> : <ToggleRight className="h-3.5 w-3.5" />}
                    {u.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => { setSelectedUser(u); setConfirmAction('delete'); }}
                    className="flex items-center justify-center rounded-lg px-3 py-2 text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40 transition-all cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {meta?.last_page > 1 && (
            <Pagination currentPage={meta.current_page} lastPage={meta.last_page} total={meta.total} onPageChange={setPage} />
          )}
        </>
      )}

      <Dialog
        isOpen={!!confirmAction}
        onClose={() => { setConfirmAction(null); setSelectedUser(null); }}
        onConfirm={() => {
          if (confirmAction === 'toggle') toggleMutation.mutate(selectedUser.id);
          if (confirmAction === 'delete') deleteMutation.mutate(selectedUser.id);
        }}
        loading={toggleMutation.isPending || deleteMutation.isPending}
        title={confirmAction === 'toggle' ? 'Toggle User Status' : 'Delete User'}
        message={
          confirmAction === 'toggle'
            ? `Are you sure you want to ${selectedUser?.is_active ? 'deactivate' : 'activate'} ${selectedUser?.name}?`
            : `Are you sure you want to delete ${selectedUser?.name}? This action cannot be undone.`
        }
        confirmLabel={confirmAction === 'toggle' ? (selectedUser?.is_active ? 'Deactivate' : 'Activate') : 'Delete'}
        variant={confirmAction === 'delete' ? 'danger' : 'primary'}
      />

      {/* Edit User Modal */}
      <Modal isOpen={!!editingUser} onClose={() => setEditingUser(null)} title="Edit User" size="md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Role</label>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
            >
              <option value="student">Student</option>
              <option value="mentor">Mentor</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setEditingUser(null)} disabled={editMutation.isPending}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveEdit} loading={editMutation.isPending}>
              {editMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
