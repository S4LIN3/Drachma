/**
 * UserProfileModal — view and update authenticated user profile & password.
 */
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { X, User, Mail, Lock, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

export function UserProfileModal({ isOpen, onClose }) {
  const { user, updateProfile, logout } = useAuth();

  const [tab, setTab] = useState('profile');
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm({ name: user?.name || '', email: user?.email || '' });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setError('');
      setSuccess('');
    }
  }, [isOpen, user?.name, user?.email]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const update = (setter) => (field) => (e) => {
    setter((prev) => ({ ...prev, [field]: e.target.value }));
    setError('');
    setSuccess('');
  };

  async function handleProfileSave(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Enter a valid email address');
      return;
    }
    setIsLoading(true);
    setError('');
    setSuccess('');
    try {
      const result = await updateProfile({ name: form.name.trim(), email: form.email.trim().toLowerCase() });
      if (result.success) {
        setSuccess('Profile updated');
      } else {
        setError(result.error || 'Update failed');
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePasswordSave(e) {
    e.preventDefault();
    if (!pwdForm.currentPassword) {
      setError('Current password is required');
      return;
    }
    if (pwdForm.newPassword.length < 8) {
      setError('New password must be at least 8 characters');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccess('');
    try {
      const result = await updateProfile({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      if (result.success) {
        setSuccess('Password updated');
        setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setError(result.error || 'Password change failed');
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in-scale">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="bg-white dark:bg-[#16191E] rounded-lg border border-neutral-200 dark:border-neutral-800 shadow-xl max-w-md w-full flex flex-col text-neutral-900 dark:text-neutral-100 overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-850">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-neutral-500" />
            <h3 id="profile-modal-title" className="text-sm font-semibold">
              Account
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-4 pb-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 flex items-center justify-center font-semibold text-sm shrink-0">
            {user?.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-neutral-900 dark:text-white truncate">{user?.name}</p>
            <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
          </div>
        </div>

        <div className="px-5">
          <div className="flex gap-1 p-0.5 bg-neutral-100 dark:bg-neutral-850 rounded-md border border-neutral-200 dark:border-neutral-750">
            {['profile', 'password'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t);
                  setError('');
                  setSuccess('');
                }}
                className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors ${
                  tab === t
                    ? 'bg-white dark:bg-neutral-750 text-neutral-900 dark:text-white shadow-sm font-semibold'
                    : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                }`}
              >
                {t === 'profile' ? 'Profile' : 'Password'}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {error && (
            <div className="flex items-center gap-2 p-2.5 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 p-2.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleProfileSave} className="space-y-3">
              <div>
                <label htmlFor="profile-name" className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                  Name
                </label>
                <div className="relative">
                  <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                  <input
                    id="profile-name"
                    type="text"
                    value={form.name}
                    onChange={update(setForm)('name')}
                    className="w-full pl-8 pr-3 py-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600 text-neutral-900 dark:text-neutral-100"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="profile-email" className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                  <input
                    id="profile-email"
                    type="email"
                    value={form.email}
                    onChange={update(setForm)('email')}
                    className="w-full pl-8 pr-3 py-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600 text-neutral-900 dark:text-neutral-100"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-md font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </form>
          )}

          {tab === 'password' && (
            <form onSubmit={handlePasswordSave} className="space-y-3">
              {['currentPassword', 'newPassword', 'confirmPassword'].map((field) => (
                <div key={field}>
                  <label htmlFor={`pwd-${field}`} className="block text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                    {field === 'currentPassword'
                      ? 'Current Password'
                      : field === 'newPassword'
                      ? 'New Password'
                      : 'Confirm New Password'}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                    <input
                      id={`pwd-${field}`}
                      type="password"
                      value={pwdForm[field]}
                      onChange={update(setPwdForm)(field)}
                      placeholder={field === 'newPassword' ? 'At least 8 characters' : ''}
                      className="w-full pl-8 pr-3 py-2 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-850 focus:outline-none focus:border-emerald-600 text-neutral-900 dark:text-neutral-100"
                    />
                  </div>
                </div>
              ))}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-md font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Updating...</span>
                  </>
                ) : (
                  'Update Password'
                )}
              </button>
            </form>
          )}
        </div>

        <div className="px-4 py-3 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50 dark:bg-neutral-850">
          <button
            type="button"
            onClick={() => {
              logout();
              onClose();
            }}
            className="px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md transition-colors border border-red-200 dark:border-red-800"
          >
            Sign Out
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:opacity-90"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
