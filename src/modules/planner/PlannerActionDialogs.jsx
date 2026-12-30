import { LIMITS, checkAll, validateOption, validateTemplateName } from '../../common/utils/validation.js';
import { useEffect, useState } from 'react';
import { Copy, Bookmark } from 'lucide-react';
import { Modal } from '../../common/components/Modal.jsx';
import { DAY_KEYS, getDayStatus } from '../../common/utils/dateUtils.js';

const FULL_DAYS = {
  monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday',
  friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday',
};

export function DuplicateDayModal({ source, plan, isPartialWeek, onClose, onConfirm }) {
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTarget('');
    setBusy(false);
  }, [source]);

  const targetDay = plan?.days?.find((d) => d.dayOfWeek === target);

  const confirm = async () => {
    if (!target || busy) return;
    if (!checkAll(
      validateOption(target, DAY_KEYS.filter((d) => d !== source), 'Destination day'),
      targetDay ? '' : 'Select a valid destination day',
    )) return;
    setBusy(true);
    try {
      const ok = await onConfirm(source, target);
      if (ok !== false) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(source && plan)}
      onClose={busy ? undefined : onClose}
      title="Duplicate day"
      size="md"
      scrollBody
      footer={(
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn-primary" onClick={confirm} disabled={!target || busy}>
            <Copy size={15} /> {busy ? 'Duplicating…' : 'Duplicate day'}
          </button>
        </>
      )}
    >
      <fieldset className="duplicate-day">
        <legend>Copy {FULL_DAYS[source] || 'this day'} to:</legend>
        <div className="duplicate-day__grid">
          {DAY_KEYS.map((key, i) => {
            const day = plan?.days?.find((d) => d.dayOfWeek === key);
            if (!day) return null;
            const past = isPartialWeek && getDayStatus(i, plan.weekStart).isMissed;
            const same = key === source;
            const disabled = past || same || busy;
            const count = day.plannedExercises?.length || 0;
            return (
              <label key={key} className={`duplicate-day__option${target === key ? ' is-selected' : ''}${disabled ? ' is-disabled' : ''}`}>
                <input
                  type="radio"
                  name="duplicate-target-day"
                  value={key}
                  checked={target === key}
                  disabled={disabled}
                  onChange={() => setTarget(key)}
                />
                <span>
                  <strong>{FULL_DAYS[key]}</strong>
                  <small>
                    {same ? 'Source day' : past ? 'Past day' : day.isRestDay ? 'Rest day'
                      : `${day.focus || 'Training'} · ${count} exercise${count === 1 ? '' : 's'}`}
                  </small>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="duplicate-day__note" aria-live="polite">
        {targetDay
          ? `${FULL_DAYS[target]} will be replaced with the saved ${FULL_DAYS[source]} workout.`
          : 'Choose a destination day. Its existing workout will be replaced.'}
        {' '}Duplication uses the last saved plan.
      </p>
    </Modal>
  );
}

export function SaveTemplateModal({ open, onClose, onSave }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setName('');
  }, [open]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy || !checkAll(validateTemplateName(name))) return;
    setBusy(true);
    try {
      const ok = await onSave(name.trim());
      if (ok !== false) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={busy ? undefined : onClose} title="Save weekly template" size="sm">
      <form className="template-dialog" onSubmit={submit}>
        <label htmlFor="planner-template-name">Template name</label>
        <input
          id="planner-template-name"
          data-autofocus="true"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={LIMITS.templateName}
          autoComplete="off"
        />
        <div className="template-dialog__actions">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={!name.trim() || busy}>
            <Bookmark size={15} /> {busy ? 'Saving…' : 'Save template'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
