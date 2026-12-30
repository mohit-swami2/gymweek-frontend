import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Modal } from './Modal.jsx';

export function LogoutConfirmModal({ open, onClose, onConfirm, message }) {
  const [busy, setBusy] = useState(false);
  const close = () => { if (!busy) onClose(); };

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Log out?"
      size="sm"
      footer={(
        <>
          <button type="button" className="btn-secondary" data-autofocus="true" onClick={close} disabled={busy}>Cancel</button>
          <button type="button" className="btn-danger" onClick={confirm}>Log out</button>
        </>
      )}
    >
      <div className="logout-confirm">
        <span className="logout-confirm__icon" aria-hidden="true"><TriangleAlert size={22} /></span>
        <p>{message || 'Are you sure you want to log out? You will need to sign in again to continue.'}</p>
      </div>
    </Modal>
  );
}
