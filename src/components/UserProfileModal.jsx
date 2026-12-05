import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Modal, Button, Field, Input, SegmentedControl } from './ui';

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

export function UserProfileModal({ isOpen, onClose }) {
  const { user, updateProfile } = useAuth();

  const [tab, setTab] = useState('profile');
  const [name, setName] = useState(user?.name || '');
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(user?.name || '');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setError('');
      setSuccess('');
    }
  }, [isOpen, user?.name]);

  const isProfileDirty = name.trim() !== (user?.name || '').trim() && name.trim().length > 0;
  const isPasswordValid =
    pwdForm.currentPassword.length > 0 &&
    pwdForm.newPassword.length >= 8 &&
    pwdForm.newPassword === pwdForm.confirmPassword;

  const strength = getPasswordStrength(pwdForm.newPassword);

  async function handleProfileSave(e) {
    e?.preventDefault();
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    setIsLoading(true);
    setError('');
    setSuccess('');
    try {
      const result = await updateProfile({ name: name.trim() });
      if (result.success) {
        setSuccess('Name updated');
      } else {
        setError(result.error || 'Update failed');
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePasswordSave(e) {
    e?.preventDefault();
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

  const canSubmit = tab === 'profile' ? isProfileDirty : isPasswordValid;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Account"
      size="sm"
      showCloseX
      disableBackdropClose={isProfileDirty || pwdForm.newPassword.length > 0}
      footer={
        <Button
          variant="primary"
          loading={isLoading}
          disabled={!canSubmit}
          onClick={tab === 'profile' ? handleProfileSave : handlePasswordSave}
        >
          Save changes
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Avatar block: 40px circle, name 20/28, email 13px secondary */}
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-brand-tint text-brand flex items-center justify-center font-semibold text-body shrink-0 select-none">
            {user?.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <div className="text-title text-ink-primary truncate">{user?.name}</div>
            <div className="text-sub text-ink-secondary truncate">{user?.email}</div>
          </div>
        </div>

        <SegmentedControl
          fullWidth
          ariaLabel="Account sections"
          value={tab}
          onChange={(t) => {
            setTab(t);
            setError('');
            setSuccess('');
          }}
          options={[
            { value: 'profile', label: 'Profile' },
            { value: 'password', label: 'Password' },
          ]}
        />

        {error && (
          <p className="flex items-center gap-2 text-label text-danger" role="alert">
            <AlertCircle size={16} strokeWidth={1.75} className="shrink-0" />
            <span>{error}</span>
          </p>
        )}

        {success && (
          <p className="flex items-center gap-2 text-label text-success" role="status">
            <CheckCircle2 size={16} strokeWidth={1.75} className="shrink-0" />
            <span>{success}</span>
          </p>
        )}

        {tab === 'profile' ? (
          <form onSubmit={handleProfileSave} className="space-y-4">
            <Field label="Name" htmlFor="profile-name">
              <Input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                  setSuccess('');
                }}
              />
            </Field>

            <Field
              label="Email"
              htmlFor="profile-email-readonly"
              helper="Email changes require account verification"
            >
              <Input
                id="profile-email-readonly"
                type="email"
                value={user?.email || ''}
                readOnly
                disabled
                className="bg-sunken text-ink-secondary cursor-not-allowed"
              />
            </Field>
          </form>
        ) : (
          <form onSubmit={handlePasswordSave} className="space-y-4">
            <Field label="Current password" htmlFor="pwd-currentPassword">
              <Input
                id="pwd-currentPassword"
                type="password"
                value={pwdForm.currentPassword}
                onChange={(e) => {
                  setPwdForm((p) => ({ ...p, currentPassword: e.target.value }));
                  setError('');
                  setSuccess('');
                }}
              />
            </Field>

            <Field
              label="New password"
              htmlFor="pwd-newPassword"
              helper="Must be at least 8 characters"
            >
              <Input
                id="pwd-newPassword"
                type="password"
                value={pwdForm.newPassword}
                onChange={(e) => {
                  setPwdForm((p) => ({ ...p, newPassword: e.target.value }));
                  setError('');
                  setSuccess('');
                }}
              />
              {pwdForm.newPassword.length > 0 && (
                <div className="pt-1 space-y-1">
                  <div className="grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((seg) => (
                      <div
                        key={seg}
                        className={`h-1 rounded-full ${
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

            <Field label="Confirm new password" htmlFor="pwd-confirmPassword">
              <Input
                id="pwd-confirmPassword"
                type="password"
                value={pwdForm.confirmPassword}
                onChange={(e) => {
                  setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }));
                  setError('');
                  setSuccess('');
                }}
              />
            </Field>
          </form>
        )}
      </div>
    </Modal>
  );
}
