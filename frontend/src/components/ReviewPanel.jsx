import { useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { FormError } from './States.jsx';
import { PriorityPill, StatusTag } from './Pills.jsx';
import { FLAG_LABEL, VERIFICATION_LABEL, affectedText, dispatchBlock } from '../lib/review.js';

/**
 * The coordinator's decisions about one report before a technician is sent: which incident it belongs to,
 * and whether it is verified. `onChanged` reloads the fault after a decision.
 */
export default function ReviewPanel({ fault, onChanged }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  const { incident, suggestedIncident, flags } = fault;
  const waiting = fault.status === 'REPORTED';
  const block = dispatchBlock(fault);

  async function send(path, body, message) {
    setBusy(true);
    setError('');
    try {
      await api(`/faults/${fault.id}/${path}`, { method: 'POST', body });
      await onChanged();
      setNote('');
      toast(message);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  }

  const decide = (decision, message) => send('verify', { decision, note }, message);

  return (
    <section className="panel">
      <h2 className="panel-head m-0">Incident and verification</h2>
      <div className="flex flex-col gap-4 p-4 text-sm">
        <div>
          <div className="eyebrow text-muted">Incident</div>
          {incident ? (
            <p className="m-0 mt-1 flex flex-wrap items-center gap-2">
              <span className="font-bold">{incident.reference}</span>
              <span>{affectedText(incident.reportCount)}</span>
              <PriorityPill priority={incident.priority} />
              <span className="text-muted">score {incident.priorityScore}</span>
            </p>
          ) : (
            <p className="m-0 mt-1 text-muted">
              Not grouped. Only outages and low voltage can share an incident.
            </p>
          )}
        </div>

        {suggestedIncident && (
          <div className="rounded-control border border-line p-3">
            <p className="m-0 font-semibold">
              Possibly the same fault as {suggestedIncident.reference} (
              {affectedText(suggestedIncident.reportCount)}).
            </p>
            <p className="m-0 mt-1 text-muted">
              It is close in place and time, which suggests one cause but does not prove it. Group
              the reports only if you agree.
            </p>
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                className="btn btn-volt flex-1"
                disabled={busy}
                onClick={() =>
                  send(
                    'incident-match',
                    { decision: 'CONFIRM' },
                    `Grouped into ${suggestedIncident.reference}.`
                  )
                }
              >
                Same incident
              </button>
              <button
                type="button"
                className="btn btn-outline flex-1"
                disabled={busy}
                onClick={() =>
                  send('incident-match', { decision: 'DISMISS' }, 'Kept as a separate incident.')
                }
              >
                Separate fault
              </button>
            </div>
          </div>
        )}

        <div>
          <div className="eyebrow text-muted">Verification</div>
          <p className="m-0 mt-1 flex flex-wrap items-center gap-2">
            <StatusTag>{VERIFICATION_LABEL[fault.verification]}</StatusTag>
            {fault.verificationNote && <span>{fault.verificationNote}</span>}
          </p>
          {flags.length > 0 ? (
            <ul className="m-0 mt-2 list-disc pl-5">
              {flags.map((flag) => (
                <li key={flag}>{FLAG_LABEL[flag] ?? flag}</li>
              ))}
            </ul>
          ) : (
            <p className="m-0 mt-1 text-muted">The automatic checks found nothing unusual.</p>
          )}
          {block && waiting && <p className="m-0 mt-2 font-semibold">{block}</p>}
        </div>

        {waiting && (
          <div className="flex flex-col gap-2">
            <label htmlFor="verify-note" className="eyebrow">
              Note (needed to reject or ask for information)
            </label>
            <input
              id="verify-note"
              className="field"
              value={note}
              maxLength={500}
              disabled={busy}
              onChange={(event) => setNote(event.target.value)}
            />
            <FormError>{error}</FormError>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-volt"
                disabled={busy}
                onClick={() => decide('VERIFIED', 'Report verified.')}
              >
                Verify
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy || !note.trim()}
                onClick={() => decide('NEEDS_INFO', 'More information requested.')}
              >
                Ask for information
              </button>
              <button
                type="button"
                className="btn self-start border-danger text-danger"
                disabled={busy || !note.trim()}
                onClick={() => decide('REJECTED', 'Report rejected.')}
              >
                Reject as false
              </button>
            </div>
          </div>
        )}
        {!waiting && <FormError>{error}</FormError>}
      </div>
    </section>
  );
}
