import React, { useEffect, useRef, useState, useCallback } from 'react';
import { X } from 'lucide-react';

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null);
}

function useOverlayLifecycle({ isOpen, onClose, disableBackdropClose, dialogRef }) {
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement;

    const timer = requestAnimationFrame(() => {
      if (!dialogRef.current) return;
      const active = document.activeElement;
      if (!dialogRef.current.contains(active)) {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length > 0) {
          focusables[0].focus();
        } else {
          dialogRef.current.focus();
        }
      }
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(timer);
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose, dialogRef]);

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !disableBackdropClose) {
      onClose?.();
    }
  };

  return { handleBackdropClick };
}

function useScrollHairlines(isOpen) {
  const bodyRef = useRef(null);
  const [hasTopHairline, setHasTopHairline] = useState(false);
  const [hasBottomHairline, setHasBottomHairline] = useState(false);

  const checkScroll = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    setHasTopHairline(el.scrollTop > 1);
    setHasBottomHairline(el.scrollHeight - el.clientHeight - el.scrollTop > 1);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const raf = requestAnimationFrame(checkScroll);
    window.addEventListener('resize', checkScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', checkScroll);
    };
  }, [isOpen, checkScroll]);

  return { bodyRef, hasTopHairline, hasBottomHairline, checkScroll };
}

/**
 * Shared Overlay Header / Scrollable Body / 56px Footer renderer.
 */
function OverlayShell({
  title,
  subtitle,
  titleId,
  showCloseX,
  onClose,
  footer,
  footerLeft,
  bodyRef,
  hasTopHairline,
  hasBottomHairline,
  onScroll,
  isMobileSheet = false,
  children,
}) {
  return (
    <>
      {isMobileSheet && (
        <div className="sm:hidden flex items-center justify-center h-11 shrink-0" aria-hidden="true">
          <div className="w-8 h-1 rounded-full bg-inputBorder" />
        </div>
      )}

      <div
        className={`px-6 ${isMobileSheet ? 'pt-0 sm:pt-5' : 'pt-5'} pb-4 flex items-start justify-between gap-4 shrink-0 ${
          hasTopHairline ? 'border-b border-hairline' : ''
        }`}
      >
        <div className="min-w-0">
          <h2 id={titleId} className="text-title text-ink-primary truncate">
            {title}
          </h2>
          {subtitle && <p className="text-sub text-ink-secondary mt-1">{subtitle}</p>}
        </div>

        {showCloseX && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 min-w-[32px] min-h-[32px] sm:w-8 sm:h-8 max-sm:w-11 max-sm:h-11 rounded-sm inline-flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-sunken transition-colors shrink-0"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        )}
      </div>

      <div
        ref={bodyRef}
        onScroll={onScroll}
        className="px-6 py-4 flex-1 overflow-y-auto min-h-0"
      >
        {children}
      </div>

      {(footer || footerLeft) && (
        <div
          className={`min-h-[56px] py-2 sm:py-0 sm:h-14 px-4 sm:px-6 shrink-0 flex flex-wrap items-center ${
            footerLeft ? 'justify-between' : 'justify-end'
          } gap-2 ${hasBottomHairline ? 'border-t border-hairline' : ''}`}
        >
          {footerLeft ? <div className="text-label text-ink-tertiary min-w-0">{footerLeft}</div> : null}
          <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">{footer}</div>
        </div>
      )}
    </>
  );
}

/**
 * Modal — centered 480px (sm) or 720px (lg) desktop, full-height sheet on mobile.
 */
export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'sm',
  showCloseX = true,
  disableBackdropClose = false,
  footer,
  footerLeft,
  titleId = 'modal-title',
  children,
}) {
  const dialogRef = useRef(null);
  const { handleBackdropClick } = useOverlayLifecycle({
    isOpen,
    onClose,
    disableBackdropClose,
    dialogRef,
  });
  const { bodyRef, hasTopHairline, hasBottomHairline, checkScroll } = useScrollHairlines(isOpen);

  useEffect(() => {
    if (isOpen) checkScroll();
  }, [isOpen, children, checkScroll]);

  if (!isOpen) return null;

  const widthClass = size === 'lg' ? 'sm:max-w-[720px]' : 'sm:max-w-[480px]';

  return (
    <div
      onMouseDown={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[var(--scrim)]"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${widthClass} h-full sm:h-auto sm:max-h-[90vh] bg-surface rounded-none sm:rounded-lg shadow-overlay flex flex-col overflow-hidden animate-overlay focus:outline-none`}
      >
        <OverlayShell
          title={title}
          subtitle={subtitle}
          titleId={titleId}
          showCloseX={showCloseX}
          onClose={onClose}
          footer={footer}
          footerLeft={footerLeft}
          bodyRef={bodyRef}
          hasTopHairline={hasTopHairline}
          hasBottomHairline={hasBottomHairline}
          onScroll={checkScroll}
          isMobileSheet
        >
          {children}
        </OverlayShell>
      </div>
    </div>
  );
}

/**
 * Drawer — right-anchored 440px full-height desktop, full-width sheet on mobile.
 */
export function Drawer({
  isOpen,
  onClose,
  title,
  subtitle,
  showCloseX = false,
  disableBackdropClose = false,
  footer,
  footerLeft,
  titleId = 'drawer-title',
  children,
}) {
  const dialogRef = useRef(null);
  const { handleBackdropClick } = useOverlayLifecycle({
    isOpen,
    onClose,
    disableBackdropClose,
    dialogRef,
  });
  const { bodyRef, hasTopHairline, hasBottomHairline, checkScroll } = useScrollHairlines(isOpen);

  useEffect(() => {
    if (isOpen) checkScroll();
  }, [isOpen, children, checkScroll]);

  if (!isOpen) return null;

  return (
    <div
      onMouseDown={handleBackdropClick}
      className="fixed inset-0 z-50 flex justify-end bg-[var(--scrim)]"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full sm:max-w-[440px] h-full bg-surface rounded-none sm:rounded-l-lg shadow-overlay flex flex-col overflow-hidden animate-drawer focus:outline-none"
      >
        <OverlayShell
          title={title}
          subtitle={subtitle}
          titleId={titleId}
          showCloseX={showCloseX}
          onClose={onClose}
          footer={footer}
          footerLeft={footerLeft}
          bodyRef={bodyRef}
          hasTopHairline={hasTopHairline}
          hasBottomHairline={hasBottomHairline}
          onScroll={checkScroll}
        >
          {children}
        </OverlayShell>
      </div>
    </div>
  );
}
