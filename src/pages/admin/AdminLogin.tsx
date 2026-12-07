import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useConvex } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { Shield, XCircle, Loader2, ArrowLeft, Lock } from 'lucide-react';

export default function AdminLogin() {
  const navigate = useNavigate();
  const convex = useConvex();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check if a valid session already exists
  useEffect(() => {
    const token = localStorage.getItem('admin_session_token');
    if (!token) {
      setIsChecking(false);
      return;
    }
    let cancelled = false;
    convex
      .query(api.admin.isAdmin, { session_token: token })
      .then((result) => {
        if (cancelled) return;
        if (result && result.isAdmin) {
          navigate('/admin', { replace: true });
        } else {
          localStorage.removeItem('admin_session_token');
          localStorage.removeItem('admin_email');
          setIsChecking(false);
        }
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem('admin_session_token');
        localStorage.removeItem('admin_email');
        setIsChecking(false);
      });
    return () => { cancelled = true; };
  }, [navigate, convex]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Sign in failed. Please try again.');
        setPassword('');
        return;
      }
      localStorage.setItem('admin_session_token', data.sessionToken);
      localStorage.setItem('admin_email', data.email);
      localStorage.removeItem('admin_picture');
      navigate('/admin', { replace: true });
    } catch {
      setError('Could not reach the sign-in service. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isChecking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        {/* Back link */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-zinc-500 hover:text-zinc-300 transition-colors mb-8 text-sm min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to site
        </button>

        {/* Card */}
        <div className="bg-zinc-900/60 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
          {/* Logo */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Shield className="w-8 h-8 text-zinc-950" />
            </div>
          </div>

          <h1 className="text-2xl font-bold text-white text-center mb-2">
            Admin Access
          </h1>
          <p className="text-zinc-400 text-center text-sm mb-8">
            Enter the admin password to manage the library.
          </p>

          {/* Error */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-900/20 border border-red-800/40 rounded-xl p-4 mb-6 flex items-start gap-3"
              role="alert"
            >
              <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-red-300 text-sm font-medium">Access Denied</p>
                <p className="text-red-400/80 text-xs mt-1 break-words">{error}</p>
              </div>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-zinc-300 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" aria-hidden="true" />
                <input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  autoFocus
                  required
                  placeholder="Enter admin password"
                  className="w-full pl-11 pr-4 py-3.5 min-h-[48px] bg-zinc-800/60 border border-zinc-700 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3.5 min-h-[48px] bg-amber-500 hover:bg-amber-600 text-zinc-950 font-semibold rounded-xl transition-all disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Sign in
                </>
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
