'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRequestLoginCode, useVerifyLoginCode } from '@/hooks/useAuth';
import type { RequestLoginCodeInput } from '@/types/auth';
import { ApiError } from '@/lib/api-client';
import { authReturnPath, isHealthCheck } from '@/lib/auth-return';
import { useLanguage } from '@/components/i18n/LanguageProvider';
import { portalHref, portalLogin } from '@/lib/portal-links';

function codeError(error: unknown, verifying: boolean) {
  if (error instanceof ApiError) {
    if (error.status === 429) return 'Please wait one minute before trying again.';
    if (error.status === 401) return 'The code is invalid or has expired. Please try again.';
    if (error.status === 409) return 'You already have a Hub profile. Log in with this email.';
    if (error.status === 404 && error.message.startsWith('No account exists')) return 'Create a free Hub profile with this email to continue.';
    if (error.status === 400 && !verifying) return 'Enter a valid email address.';
  }
  return verifying ? 'Unable to verify the code. Please try again.' : 'Unable to send a code. Please try again.';
}

export function PasswordlessAuthForm({ mode }: { mode: RequestLoginCodeInput['mode'] }) {
  const router = useRouter();
  const { locale } = useLanguage();
  const requestCode = useRequestLoginCode();
  const verifyCode = useVerifyLoginCode();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [developmentCode, setDevelopmentCode] = useState<string | null>(null);
  const [returnTo, setReturnTo] = useState('');
  const healthCheck = mode === 'HEALTH_CHECK' || isHealthCheck(returnTo);
  const authMode = healthCheck ? 'HEALTH_CHECK' : mode;
  const isSignup = authMode === 'SIGNUP';

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const target = mode === 'HEALTH_CHECK'
      ? `/health-check${window.location.search}`
      : authReturnPath(params.get('returnTo'));
    setReturnTo(target);
    const targetUrl = new URL(target || '/', window.location.origin);
    const prefilledEmail = params.get('email') || targetUrl.searchParams.get('email');
    if (prefilledEmail) setEmail(prefilledEmail);
  }, [mode]);

  const returnToQuery = encodeURIComponent(returnTo);
  const registerHref = returnTo ? `/register?returnTo=${returnToQuery}` : '/register';
  const loginHref = returnTo ? `/login?returnTo=${returnToQuery}` : '/login';

  function sendCode() {
    requestCode.mutate(
      { email: email.trim(), mode: authMode },
      {
        onSuccess: (result) => {
          setCodeSent(true);
          setCode('');
          verifyCode.reset();
          setDevelopmentCode(result.developmentCode ?? null);
        },
      },
    );
  }

  function handleRequestCode(event: FormEvent) {
    event.preventDefault();
    sendCode();
  }

  function handleVerifyCode(event: FormEvent) {
    event.preventDefault();
    verifyCode.mutate(
      { email: email.trim(), code, mode: authMode },
      { onSuccess: (result) => {
        // Inline Health Check reads the new session directly. OnboardingGuard
        // handles incomplete profiles, so there is no competing navigation.
        if (mode === 'HEALTH_CHECK') return;
        if (result.user.onboardingCompletedAt !== null) router.replace(returnTo || '/');
        else router.replace(`/onboarding${returnTo ? `?returnTo=${returnToQuery}${healthCheck ? '&entryAsset=Health%20Check' : ''}` : ''}`);
      } },
    );
  }

  function changeEmail() {
    setCodeSent(false);
    setCode('');
    setDevelopmentCode(null);
    requestCode.reset();
    verifyCode.reset();
  }

  return (
    <div className="container-page flex justify-center py-16">
      <div className="w-full min-w-0 max-w-md">
        <h1 className="text-2xl font-semibold text-ink">
          {codeSent ? 'Verify your email' : healthCheck ? 'Procurement Health Check' : isSignup ? 'Create Hub account' : 'Hub login'}
        </h1>
        {codeSent ? (
          <p className="mt-2 text-sm leading-6 text-ink-muted" role="status">
            <span>Enter the six-digit code sent to</span>{' '}
            <bdi className="break-all font-medium text-ink" data-no-translate>{email}</bdi>.
          </p>
        ) : (
          <div className="mt-2 space-y-2 text-sm leading-6 text-ink-muted">
            <p>The Intelligence Hub and the buyer and supplier portal use separate accounts. You can use the same work email for both.</p>
            <p>{healthCheck
              ? 'Verify your email to start. If this is your first visit, verification creates a free Hub profile.'
              : isSignup ? 'Verify your email to create your free Hub profile.' : 'Enter the email you use for the Hub.'}</p>
          </div>
        )}

        {!codeSent ? (
          <form onSubmit={handleRequestCode} className="mt-6 flex flex-col gap-3">
            <input required type="email" aria-label="Work email" disabled={requestCode.isPending} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Work email" className="rounded-lg border border-border bg-canvas-raised px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none" />
            <button type="submit" disabled={requestCode.isPending} className="mt-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60">
              {requestCode.isPending ? 'Sending code…' : 'Email me a verification code'}
            </button>
            {requestCode.error && <p role="alert" className="text-sm text-negative">{codeError(requestCode.error, false)}</p>}
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="mt-6 flex flex-col gap-3">
            <input required type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-digit verification code" aria-label="Verification code" className="rounded-lg border border-border bg-canvas-raised px-3 py-2 text-center font-mono text-lg tracking-[0.35em] text-ink placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-ink-faint focus:border-accent focus:outline-none" />
            {developmentCode && <p className="rounded-lg border border-border bg-canvas-raised p-3 text-xs text-ink-muted">Development code: <span className="font-mono font-semibold text-ink">{developmentCode}</span></p>}
            <button type="submit" disabled={verifyCode.isPending || requestCode.isPending || code.length !== 6} className="mt-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-60">
              {verifyCode.isPending ? 'Verifying…' : 'Verify and continue'}
            </button>
            {verifyCode.error && <p role="alert" className="text-sm text-negative">{codeError(verifyCode.error, true)}</p>}
            {requestCode.error && <p role="alert" className="text-sm text-negative">{codeError(requestCode.error, false)}</p>}
            <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
              <button type="button" onClick={sendCode} disabled={requestCode.isPending || verifyCode.isPending} className="text-accent hover:underline disabled:opacity-60">{requestCode.isPending ? 'Sending…' : 'Send another code'}</button>
              <button type="button" onClick={changeEmail} disabled={requestCode.isPending || verifyCode.isPending} className="text-accent hover:underline">Change email</button>
            </div>
          </form>
        )}

        {!codeSent && (
          <div className="mt-6 space-y-3 text-center text-sm">
            {!healthCheck && (
              <Link href={isSignup ? loginHref : registerHref} className="block text-accent hover:underline">
                {isSignup ? 'Hub login' : 'Create Hub account'}
              </Link>
            )}
            <a href={portalHref(portalLogin.href, locale)} className="block text-ink-muted underline underline-offset-4">Go to the buyer and supplier portal</a>
          </div>
        )}
      </div>
    </div>
  );
}
