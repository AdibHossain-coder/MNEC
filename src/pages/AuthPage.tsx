import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Atom,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { PageWrapper } from '../components/layout/PageWrapper';
import type { MembershipVerificationResult } from '../types/database';

export const AuthPage: React.FC = () => {
  const { user, profile, signIn, signUpWithMembership } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const prefilledId = searchParams.get('id') ?? '';

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Registration State (Offline-to-Online Verification)
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [studentId, setStudentId] = useState('');
  const [batch, setBatch] = useState('');
  const [membershipNumber, setMembershipNumber] = useState(prefilledId);
  const [idCheckResult, setIdCheckResult] = useState<MembershipVerificationResult | null>(null);
  const [checkingId, setCheckingId] = useState(false);
  const [registering, setRegistering] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (prefilledId) {
      setMode('register');
      setMembershipNumber(prefilledId);
    }
  }, [prefilledId]);

  // Redirect already authenticated members
  if (user && profile) {
    const destination =
      (location.state as { from?: string } | null)?.from ||
      (profile.role === 'admin' ? '/admin' : '/dashboard');
    return <Navigate to={destination} replace />;
  }

  const handleCheckId = async () => {
    setError(null);
    setIdCheckResult(null);
    const cleaned = membershipNumber.trim().toUpperCase();
    if (!cleaned) {
      setError('Enter your MNEC Membership Number first (e.g., MNEC-2026-001).');
      return;
    }

    setCheckingId(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('verify_membership_number', {
        p_membership_number: cleaned,
      });
      if (rpcError) {
        setError(rpcError.message);
      } else {
        setIdCheckResult(data as MembershipVerificationResult);
      }
    } finally {
      setCheckingId(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoggingIn(true);

    try {
      await signIn(loginEmail, loginPassword);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid login credentials.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setRegistering(true);
    try {
      const { needsEmailConfirmation } = await signUpWithMembership({
        email: regEmail,
        password: regPassword,
        fullName,
        studentId,
        batch,
        membershipNumber,
      });

      if (needsEmailConfirmation) {
        setInfoMessage(
          'Your MNEC Membership Number has been verified and claimed! Please check your email inbox to confirm your address, then log in.'
        );
        setMode('login');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Registration failed. Ensure your MNEC Membership Number is valid and unclaimed.'
      );
    } finally {
      setRegistering(false);
    }
  };

  return (
    <PageWrapper>
      <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg">
          {/* Header */}
          <div className="bg-reactor-900 px-6 py-8 text-white sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 ring-1 ring-cyan-400/40">
                <Atom className="h-6 w-6 text-cyan-400" />
              </div>
              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-cyan-300">
                  MNEC Portal Authentication
                </span>
                <h1 className="text-xl font-bold sm:text-2xl">
                  {mode === 'login' ? 'Member & Admin Sign In' : 'Activate Offline Membership'}
                </h1>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-reactor-950 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                  mode === 'login'
                    ? 'bg-cyan-500 text-reactor-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Member Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                  mode === 'register'
                    ? 'bg-cyan-500 text-reactor-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Activate Membership ID
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {infoMessage && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{infoMessage}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="student@mist.ac.bd"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loggingIn}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-reactor-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-reactor-800 disabled:opacity-60"
                >
                  {loggingIn ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                      Signing In...
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4 text-cyan-400" />
                      Sign In to Member Hub
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 p-3.5 text-xs text-amber-900">
                  <strong>Offline-First Verification:</strong> You must enter an official,
                  unclaimed <strong>MNEC Membership Number</strong> issued by the MNEC Executive
                  Committee. Invalid or already-claimed IDs are rejected automatically by the
                  database trigger.
                </div>

                {/* Membership Number + Pre-check */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Official MNEC Membership Number *
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      required
                      value={membershipNumber}
                      onChange={(e) => {
                        setMembershipNumber(e.target.value.toUpperCase());
                        setIdCheckResult(null);
                      }}
                      placeholder="MNEC-2026-001"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm uppercase text-slate-900 focus:border-cyan-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCheckId}
                      disabled={checkingId}
                      className="shrink-0 rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-60"
                    >
                      {checkingId ? 'Checking...' : 'Verify ID'}
                    </button>
                  </div>

                  {idCheckResult && (
                    <p
                      className={`mt-1.5 text-xs font-medium ${
                        idCheckResult.valid && !idCheckResult.claimed
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {idCheckResult.message}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full academic name"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      MIST Student ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="e.g., 202328001"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Department Batch *
                    </label>
                    <input
                      type="text"
                      required
                      value={batch}
                      onChange={(e) => setBatch(e.target.value)}
                      placeholder="e.g., NSE-09"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Create Password (Min 6 characters) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={registering}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-reactor-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-reactor-800 disabled:opacity-60"
                >
                  {registering ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                      Verifying ID &amp; Creating Account...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4 text-cyan-400" />
                      Verify &amp; Register MNEC Account
                    </>
                  )}
                </button>
              </form>
            )}

            <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <KeyRound className="h-3.5 w-3.5 text-slate-400" />
              <span>Need an offline membership ID? Contact mnec@mist.ac.bd</span>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
};
