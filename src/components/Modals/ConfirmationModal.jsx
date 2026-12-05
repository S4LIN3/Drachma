import React, { useState, useEffect } from 'react';
import { Modal, Button, Field, Input } from '../ui';

/**
 * ConfirmationModal — Tier 3 (irreversible/bulk) or confirmed modal action.
 * When requireTyped is set (e.g. "DELETE"), Danger primary remains disabled until input matches.
 */
export const ConfirmationModal = ({
  isOpen,
  title = 'Confirm action',
  message = 'This action cannot be undone.',
  confirmText = 'Delete',
  cancelText = 'Cancel',
  isDestructive = true,
  requireTyped = '',
  onConfirm,
  onCancel,
}) => {
  const [typedValue, setTypedValue] = useState('');

  useEffect(() => {
    if (isOpen) setTypedValue('');
  }, [isOpen]);

  const matchesTyped = !requireTyped || typedValue.trim() === requireTyped;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      size="sm"
      showCloseX
      disableBackdropClose={isDestructive}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel}>
            {cancelText}
          </Button>
          <Button
            variant={isDestructive ? 'danger' : 'primary'}
            disabled={!matchesTyped}
            onClick={onConfirm}
          >
            {confirmText}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-body font-normal text-ink-secondary">{message}</p>

        {requireTyped && (
          <Field
            label={`Type ${requireTyped} to confirm`}
            htmlFor="confirm-typed-input"
          >
            <Input
              id="confirm-typed-input"
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
              placeholder={requireTyped}
              autoComplete="off"
              autoFocus
            />
          </Field>
        )}
      </div>
    </Modal>
  );
};
