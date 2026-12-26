import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

const modalStack = [];

const FOCUSABLE = [
  'a[href]', 'button:not([disabled])', 'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])', 'textarea:not([disabled])', 'summary',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export function Modal({ open, onClose, title, children, footer, size = 'md', backdrop = 'dark', scrollBody = false, closeOnBackdrop = true, ariaLabel }) {
  const dialogRef = useRef(null);
  const tokenRef = useRef({});
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (modalStack[modalStack.length - 1] !== tokenRef.current) return;
      if (e.key === 'Escape' && closeOnBackdrop) closeRef.current?.();
      if (e.key === 'Tab' && dialogRef.current) {
        const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
          .filter((el) => el.getClientRects().length > 0 && !el.closest('[inert]'));
        if (!items.length) {
          e.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current || !dialogRef.current.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, closeOnBackdrop]);

  useEffect(() => {
    if (!open) return undefined;
    const token = tokenRef.current;
    const previousFocus = document.activeElement;
    modalStack.push(token);
    document.body.style.overflow = 'hidden';

    const frame = requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (!dialog || dialog.contains(document.activeElement)) return;
      const preferred = dialog.querySelector('[data-autofocus="true"]');
      (preferred || dialog).focus({ preventScroll: true });
    });

    return () => {
      cancelAnimationFrame(frame);
      const index = modalStack.indexOf(token);
      if (index !== -1) modalStack.splice(index, 1);
      document.body.style.overflow = modalStack.length ? 'hidden' : '';
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  const isTraining = typeof document !== 'undefined'
    && Boolean(document.querySelector('.user-shell, .tg-page'));

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={`modal-overlay${backdrop === 'blue' ? ' modal-overlay--blue' : ''}${isTraining ? ' modal-overlay--training' : ''}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeOnBackdrop ? onClose : undefined}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-label={!title ? (ariaLabel || 'Dialog') : undefined}
            tabIndex={-1}
            className={`modal modal--${size}${scrollBody ? ' modal--scroll' : ''}`}
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 24 }}
            transition={{ type: 'spring', damping: 22, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
          >
            {(title || onClose) && (
              <div className="modal__header">
                {title && <h2 id={titleId} className="modal__title">{title}</h2>}
                {onClose && (
                  <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
                    <X size={18} />
                  </button>
                )}
              </div>
            )}
            <div className={`modal__body${scrollBody ? ' modal__body--scroll' : ''}`}>{children}</div>
            {footer && <div className="modal__footer">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
