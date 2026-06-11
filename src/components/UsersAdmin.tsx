import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  ShieldCheck, 
  UserPlus, 
  Lock, 
  Trash2, 
  Mail, 
  ShieldAlert, 
  Key,
  X
} from 'lucide-react';
import { User, UserRole } from '../types';

interface UsersAdminProps {
  token: string;
  adminUserId: string;
}

export default function UsersAdmin({ token, adminUserId }: UsersAdminProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // New staff form state
  const [isNewUserModalOpen, setIsNewUserModalOpen] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    username: '',
    password: '',
    name: '',
    email: '',
    role: 'Salesperson' as UserRole
  });

  // Reset password modal state
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetTargetUserId, setResetTargetUserId] = useState('');
  const [resetTargetUsername, setResetTargetUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/auth/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setUsers(await response.json());
      }
    } catch (err) {
      console.error('Failed to load user accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const response = await fetch('/api/auth/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newUserForm)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Error occurred.');
      }

      setSuccessMsg(`Account established successfully for ${data.user.name}.`);
      setIsNewUserModalOpen(false);
      setNewUserForm({ username: '', password: '', name: '', email: '', role: 'Salesperson' });
      fetchUsers();
    } catch (err: any) {
      setErrorMsg(err.message || 'Creation failed.');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('Password credentials must be 6 characters minimum.');
      return;
    }

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userId: resetTargetUserId, newPassword })
      });

      if (response.ok) {
        setSuccessMsg(`Security passcode override successful for [${resetTargetUsername}].`);
        setIsResetModalOpen(false);
        setNewPassword('');
      } else {
        const data = await response.json();
        throw new Error(data.message || 'Reset failed');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (user.id === 'u-admin') {
      setErrorMsg('Root administrator accounts cannot be deleted.');
      return;
    }

    if (!window.confirm(`Are you absolutely sure you want to delete staff account "${user.name}"?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/auth/users/${user.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setSuccessMsg(`Account record removed successfully.`);
        fetchUsers();
      } else {
        const data = await response.json();
        throw new Error(data.message || 'Purge failed');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const openResetPasswordModal = (user: User) => {
    setResetTargetUserId(user.id);
    setResetTargetUsername(user.username);
    setIsResetModalOpen(true);
  };

  if (loading) {
    return (
      <div className="flex h-[30vh] items-center justify-center">
        <div className="text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-xs text-slate-400 font-mono">Loading authentication tokens registries...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between font-sans">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-cyan-400" />
            System Credentials & RBAC Access
          </h1>
          <p className="text-xs text-slate-400 mt-1">Manage system administrators, cold room managers, and cash checkout salespeople.</p>
        </div>
        <button
          id="btn-register-staff-modal"
          type="button"
          onClick={() => setIsNewUserModalOpen(true)}
          className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
        >
          <UserPlus className="h-4 w-4" /> Provision Employee
        </button>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-900/30 text-emerald-300 text-xs flex items-center gap-2">
          <span>✔️</span>
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-950/20 border border-red-900/30 text-red-100 text-xs flex items-center gap-2">
          <ShieldAlert className="h-4.5 w-4.5 text-red-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Staff grid list */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {users.map((u) => {
          const isSelf = u.id === adminUserId;
          return (
            <div key={u.id} className="p-5 rounded-xl border border-slate-805 bg-slate-950 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between border-b border-slate-900 pb-3 mb-3">
                  <div>
                    <h3 className="font-bold text-white text-xs">{u.name}</h3>
                    <span className="text-[10px] text-slate-500 font-mono">@{u.username}</span>
                  </div>
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                    u.role === 'Admin' 
                      ? 'border-cyan-800 bg-cyan-950/40 text-cyan-400' 
                      : u.role === 'Manager' 
                        ? 'border-purple-800 bg-purple-950/40 text-purple-400' 
                        : 'border-emerald-800 bg-emerald-950/40 text-emerald-400'
                  }`}>
                    {u.role}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-slate-650" />
                    <span>{u.email}</span>
                  </div>
                </div>
              </div>

              {/* staff access overrides */}
              <div className="flex gap-1.5 justify-end border-t border-slate-900 pt-3 mt-4 shrink-0">
                <button
                  type="button"
                  onClick={() => openResetPasswordModal(u)}
                  className="cursor-pointer text-[10px] font-semibold text-slate-350 bg-slate-900 hover:bg-slate-805 border border-slate-850 py-1.5 px-3 rounded-lg flex items-center gap-1"
                >
                  <Key className="h-3 w-3" /> Change Password
                </button>
                {!isSelf && (
                  <button
                    type="button"
                    onClick={() => handleDeleteUser(u)}
                    className="cursor-pointer text-[10px] font-semibold text-red-400 bg-red-950/10 hover:bg-red-950/20 border border-red-900/30 py-1.5 px-3 rounded-lg flex items-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" /> Terminate Access
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL 1: PROVISION EMPLOYEE */}
      {isNewUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative"
          >
            <button 
              type="button"
              onClick={() => setIsNewUserModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-sm font-bold text-white mb-4">Provision Employee Access</h2>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Employee Full Name</label>
                <input
                  type="text"
                  required
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  placeholder="e.g. David Sterling"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Email Node address</label>
                <input
                  type="email"
                  required
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  placeholder="e.g. david@coldstore.com"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Login Username</label>
                  <input
                    type="text"
                    required
                    value={newUserForm.username}
                    onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                    placeholder="e.g. david"
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Access Role Tier</label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as UserRole })}
                    className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 cursor-pointer text-ellipsis"
                  >
                    <option value="Salesperson">🛒 Salesperson</option>
                    <option value="Manager">📋 Cold Store Manager</option>
                    <option value="Admin">🛠️ Chief Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Temporary Password</label>
                <input
                  type="password"
                  required
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  placeholder="At least 6 characters"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white"
                />
              </div>

              <div className="pt-4 border-t border-slate-900 flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setIsNewUserModalOpen(false)}
                  className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-300 py-2 px-4 rounded-lg border border-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-5 rounded-lg shadow"
                >
                  Save Employee record
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL 2: RESET PASSWORD */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative"
          >
            <button 
              type="button"
              onClick={() => setIsResetModalOpen(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
              <Lock className="h-5 w-5 text-cyan-400" />
              Passthrough Passcode Override
            </h2>
            <p className="text-xs text-slate-500 mb-4">Override temporary security parameters for staff operator <span className="font-mono text-cyan-400 font-bold">@{resetTargetUsername}</span>.</p>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">New Passcode Key</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full text-xs px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-900 flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-slate-350 py-2 px-4 rounded-lg border border-slate-850"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="cursor-pointer bg-cyan-600 hover:bg-cyan-500 text-white py-2 px-5 rounded-lg shadow"
                >
                  Save Passcode changes
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
