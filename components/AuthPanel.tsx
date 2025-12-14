import React, { useState } from 'react';
import { useAuth } from '../providers/AuthProvider';

interface AuthPanelProps {
  onSuccess?: () => void;
}

const AuthPanel: React.FC<AuthPanelProps> = ({ onSuccess }) => {
  const { signIn, signUp, loading } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        await signUp(email, password);
      }
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-2xl shadow-xl p-6 sm:p-8 space-y-5">
      <div className="text-center space-y-2">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
          {mode === 'signin' ? 'Sign in to continue' : 'Create your account'}
        </h2>
        <p className="text-slate-500 text-sm">Access your credits and chat securely.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 block">Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
            placeholder="you@example.com"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700 block">Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
            placeholder="••••••••"
          />
        </div>
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={pending || loading}
          className="w-full bg-emerald-600 text-white rounded-xl py-3.5 font-semibold hover:bg-emerald-700 transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-emerald-200 active:scale-[0.98]"
        >
          {pending || loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              Please wait...
            </span>
          ) : (
            mode === 'signin' ? 'Sign In' : 'Sign Up'
          )}
        </button>
      </form>

      <div className="text-center text-sm text-slate-500 pt-2">
        {mode === 'signin' ? (
          <button 
            className="text-emerald-600 font-semibold hover:text-emerald-700 transition-colors" 
            onClick={() => setMode('signup')}
          >
            Need an account? Sign up
          </button>
        ) : (
          <button 
            className="text-emerald-600 font-semibold hover:text-emerald-700 transition-colors" 
            onClick={() => setMode('signin')}
          >
            Already have an account? Sign in
          </button>
        )}
      </div>
    </div>
  );
};

export default AuthPanel;

