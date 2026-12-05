import React, { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Button, Field, Input, SegmentedControl } from './ui';

function getPasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: '' };
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd) || pwd.length >= 12) score += 1;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  return { score, label: labels[score] };
}

export function AuthPage({ onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setApiError('');
  };

  const markTouched = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const errors = useMemo(() => {
    const errs = {};
    if (mode === 'register' && !form.name.trim()) {
      errs.name = 'Name is required';
    }
    if (!form.email.trim()) {
      errs.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Enter a valid email address';
    }
    if (!form.password) {
      errs.password = 'Password is required';
    } else if (form.password.length < 8) {
      errs.password = 'Password must be at least 8 characters';
    }
    if (mode === 'register' && form.confirmPassword !== form.password) {
      errs.confirmPassword = 'Passwords do not match';
    }
    return errs;
  }, [form, mode]);

  const isFormValid = Object.keys(errors).length === 0;
  const strength = getPasswordStrength(form.password);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    if (!isFormValid) return;

    setIsLoading(true);
    setApiError('');

    try {
      const result =
        mode === 'login'
          ? await login({ email: form.email.trim().toLowerCase(), password: form.password })
          : await register({
              name: form.name.trim(),
              email: form.email.trim().toLowerCase(),
              password: form.password,
            });

      if (result.success) {
        onSuccess?.();
      } else {
        setApiError(result.error || 'Authentication failed');
      }
    } finally {
      setIsLoading(false);
    }
  }

  function switchMode(newMode) {
    setMode(newMode);
    setTouched({});
    setSubmitted(false);
    setApiError('');
    setShowForgotInfo(false);
    setForm({ name: '', email: '', password: '', confirmPassword: '' });
  }

  const visibleError = (field) => (submitted || touched[field] ? errors[field] : undefined);

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-page px-4 py-12">
      <div className="w-full max-w-[400px] bg-surface rounded-lg shadow-overlay p-8 space-y-6">
        {/* Brand lockup inside card, optically aligned */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-sm bg-brand-btn text-white flex items-center justify-center font-semibold text-body shrink-0 select-none">
            ₹
          </div>
          <div className="flex flex-col justify-center">
            <h1 className="text-title text-ink-primary leading-none">Drachma</h1>
            <p className="text-sub text-ink-secondary mt-1">Personal meal &amp; expense ledger</p>
          </div>
        </div>

        <SegmentedControl
          fullWidth
          ariaLabel="Authentication mode"
          value={mode}
          onChange={switchMode}
          options={[
            { value: 'login', label: 'Sign in' },
            { value: 'register', label: 'Create account' },
          ]}
        />

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <Field label="Full name" htmlFor="auth-name" error={visibleError('name')}>
              <Input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={update('name')}
                onBlur={markTouched('name')}
                placeholder="Your name"
                error={visibleError('name')}
              />
            </Field>
          )}

          <Field label="Email" htmlFor="auth-email" error={visibleError('email')}>
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={update('email')}
              onBlur={markTouched('email')}
              placeholder="you@example.com"
              error={visibleError('email')}
            />
          </Field>

          <Field
            label="Password"
            htmlFor="auth-password"
            helper={mode === 'register' && !visibleError('password') ? 'Must be at least 8 characters' : undefined}
            error={visibleError('password')}
          >
            <div className="relative">
              <Input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={form.password}
                onChange={update('password')}
                onBlur={markTouched('password')}
                placeholder="••••••••"
                error={visibleError('password')}
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary rounded-sm transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} strokeWidth={1.75} /> : <Eye size={16} strokeWidth={1.75} />}
              </button>
            </div>

            {mode === 'register' && form.password.length > 0 && (
              <div className="pt-1 space-y-1">
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((seg) => (
                    <div
                      key={seg}
                      className={`h-1 rounded-full transition-colors ${
                        strength.score >= seg
                          ? strength.score <= 1
                            ? 'bg-danger'
                            : strength.score === 2
                            ? 'bg-warning'
                            : 'bg-brand'
                          : 'bg-sunken'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-label text-ink-secondary">Strength: {strength.label}</p>
              </div>
            )}
          </Field>

          {mode === 'register' && (
            <Field
              label="Confirm password"
              htmlFor="auth-confirm-password"
              error={visibleError('confirmPassword')}
            >
              <Input
                id="auth-confirm-password"
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={update('confirmPassword')}
                onBlur={markTouched('confirmPassword')}
                placeholder="Repeat password"
                error={visibleError('confirmPassword')}
              />
            </Field>
          )}

          {apiError && (
            <p className="flex items-center gap-1 text-label text-danger" role="alert">
              <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
              <span>{apiError}</span>
            </p>
          )}

          <div className="pt-2 space-y-3">
            <Button
              type="submit"
              variant="primary"
              loading={isLoading}
              disabled={!isFormValid}
              className="w-full"
            >
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </Button>

            {mode === 'login' && (
              <div className="text-center space-y-2">
                <button
                  type="button"
                  onClick={() => setShowForgotInfo((v) => !v)}
                  className="text-sub font-medium text-brand hover:underline"
                >
                  Forgot password?
                </button>
                {showForgotInfo && (
                  <p className="text-label text-ink-secondary">
                    Ask your deployment administrator to run the password reset script.
                  </p>
                )}
              </div>
            )}

            <p className="text-label text-ink-secondary text-center">
              Your ledger is stored privately under your account.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
