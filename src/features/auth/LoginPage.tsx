import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { ApiError, useColdStartStore } from '../../lib/apiClient';
import { postLogin } from './api';
import { AuthAtelierShell } from './AuthAtelierShell';
import { useAuthStore } from './store';

interface LocationState {
  from?: { pathname?: string };
  registeredMessage?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;
  const redirectTo = state?.from?.pathname || '/dashboard';

  const token = useAuthStore((s) => s.token);
  const setSession = useAuthStore((s) => s.setSession);
  const isWakingServer = useColdStartStore((s) => s.isWakingServer);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (token) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await postLogin({ username: trimmedUsername, password });
      setSession({ token: response.access_token, username: trimmedUsername });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthAtelierShell
      title="Sign in to your workspace"
      subtitle="Enter your username and password to resume your session."
    >
      {state?.registeredMessage && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-[#B7D6C2] bg-[#EFF7F2] px-3.5 py-2.5 text-sm text-[#245C3B]"
        >
          {state.registeredMessage}
        </div>
      )}

      {isWakingServer && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2 rounded-xl border border-[#E5CFA4] bg-[#FBF4E4] px-3.5 py-2.5 text-sm text-[#82560C]"
        >
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <span>Waking up TaskFlow server...</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#E7BDB5] bg-[#FDF1EE] px-3.5 py-2.5 text-sm text-[#9B2F1D]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="login-username"
            className="block text-xs font-semibold uppercase tracking-wider text-[#5C564C]"
          >
            Username
          </label>
          <input
            id="login-username"
            name="username"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="alex_student"
            className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#171512] placeholder-[#A59D8F] transition-colors focus:border-[#171512] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-semibold uppercase tracking-wider text-[#5C564C]"
          >
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#171512] placeholder-[#A59D8F] transition-colors focus:border-[#171512] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="group w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#171512] px-4 py-3 text-sm font-semibold text-[#FCFBF8] hover:bg-[#2B2722] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              <span>Sign in</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </form>

      <p className="mt-7 border-t border-[#EAE3D5] pt-5 text-center text-sm text-[#665F54]">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="font-semibold text-[#C84B31] underline decoration-[#C84B31]/40 underline-offset-4 hover:text-[#9E3520]"
        >
          Create one
        </Link>
      </p>
    </AuthAtelierShell>
  );
}
