import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2 } from 'lucide-react';
import { ApiError, useColdStartStore } from '../../lib/apiClient';
import { postLogin, postRegister } from './api';
import { AuthAtelierShell } from './AuthAtelierShell';
import { useAuthStore } from './store';

export function RegisterPage() {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const setSession = useAuthStore((s) => s.setSession);
  const isWakingServer = useColdStartStore((s) => s.isWakingServer);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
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
    const trimmedEmail = email.trim();

    if (trimmedUsername.length < 1 || trimmedUsername.length > 100) {
      setError('Username must be between 1 and 100 characters.');
      return;
    }
    if (!trimmedEmail) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setError('Password must be between 8 and 128 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const createdUser = await postRegister({
        username: trimmedUsername,
        email: trimmedEmail,
        password,
      });

      try {
        const tokenResponse = await postLogin({ username: trimmedUsername, password });
        setSession({
          token: tokenResponse.access_token,
          username: createdUser.username,
          user: createdUser,
        });
        navigate('/dashboard', { replace: true });
      } catch {
        navigate('/login', {
          replace: true,
          state: { registeredMessage: 'Account created. Please sign in.' },
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to create account right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthAtelierShell
      title="Create your account"
      subtitle="Organize priorities, track focus sessions, and study together."
    >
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
          <div className="flex items-center justify-between">
            <label
              htmlFor="register-username"
              className="block text-xs font-semibold uppercase tracking-wider text-[#5C564C]"
            >
              Username
            </label>
            <span className="font-mono text-[11px] text-[#8E8577]">{username.length}/100</span>
          </div>
          <input
            id="register-username"
            name="username"
            type="text"
            autoComplete="username"
            maxLength={100}
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="alex_student"
            className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#171512] placeholder-[#A59D8F] transition-colors focus:border-[#171512] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-xs font-semibold uppercase tracking-wider text-[#5C564C]"
          >
            Email
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@university.edu"
            className="mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#171512] placeholder-[#A59D8F] transition-colors focus:border-[#171512] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block text-xs font-semibold uppercase tracking-wider text-[#5C564C]"
          >
            Password
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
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
              Creating account...
            </>
          ) : (
            <>
              <span>Create account</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </form>

      <p className="mt-7 border-t border-[#EAE3D5] pt-5 text-center text-sm text-[#665F54]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-[#C84B31] underline decoration-[#C84B31]/40 underline-offset-4 hover:text-[#9E3520]"
        >
          Sign in
        </Link>
      </p>
    </AuthAtelierShell>
  );
}
