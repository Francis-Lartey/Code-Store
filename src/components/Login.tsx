import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, User, ShieldAlert, ThermometerSnowflake } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (token: string, user: any) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Please specify both username and password.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Invalid username or credentials.');
      }

      onLoginSuccess(data.token, data.user);
    } catch (err: any) {
      setError(err.message || 'Server error occurred during sign-in.');
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (role: 'admin' | 'manager' | 'sales') => {
    setUsername(role);
    setPassword(`${role}123`);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4 py-12 text-slate-100">
      {/* Background visual graphics */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-cyan-500 blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-blue-600 blur-3xl"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/80 p-8 shadow-2xl backdrop-blur-xl"
        id="login_card_container"
      >
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400">
            <ThermometerSnowflake className="h-8 w-8 animate-pulse" />
          </div>
          <h1 className="font-sans text-2xl font-bold tracking-tight text-white">
            Cold Store Manager Pro
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            System Sourcing, Thermal Inventory & Checkout POS
          </p>
        </div>

        {error && (
          <div className="mt-6 flex items-start gap-2 rounded-xl bg-red-950/50 p-4 text-xs text-red-300 border border-red-900/30">
            <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Username
            </label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                <User className="h-4 w-4" />
              </span>
              <input
                id="username-field"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin, manager, sales"
                className="w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-500 focus:bg-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Password
            </label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                <Lock className="h-4 w-4" />
              </span>
              <input
                id="password-field"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-800 bg-slate-900/50 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-500 focus:bg-slate-900"
              />
            </div>
          </div>

          <button
            id="login-submit-button"
            type="submit"
            disabled={loading}
            className="mt-2 w-full cursor-pointer rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 py-3 text-sm font-semibold text-white shadow-xl hover:brightness-110 active:scale-98 transition disabled:opacity-50"
          >
            {loading ? 'Authenticating System...' : 'Access Enterprise Portal'}
          </button>
        </form>

        <div className="mt-8 border-t border-slate-800/80 pt-6">
          <p className="text-center text-xs text-slate-500">
            Quick-Fill Role Testing Profiles:
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <button
              id="fill-admin"
              type="button"
              onClick={() => fillCredentials('admin')}
              className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-2.5 py-1.5 text-[11px] font-medium text-cyan-400 hover:bg-slate-900/80 hover:text-white transition cursor-pointer"
            >
              🔑 Admin
            </button>
            <button
              id="fill-manager"
              type="button"
              onClick={() => fillCredentials('manager')}
              className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-2.5 py-1.5 text-[11px] font-medium text-purple-400 hover:bg-slate-900/80 hover:text-white transition cursor-pointer"
            >
              📋 Manager
            </button>
            <button
              id="fill-sales"
              type="button"
              onClick={() => fillCredentials('sales')}
              className="rounded-lg border border-slate-800/80 bg-slate-900/40 px-2.5 py-1.5 text-[11px] font-medium text-emerald-400 hover:bg-slate-900/80 hover:text-white transition cursor-pointer"
            >
              🛒 Salesperson
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
