import { Check, X } from 'lucide-react';

// current = index of the active step. Earlier steps are done. cancelled marks the current step as cancelled.
export default function Timeline({ steps = [], current = 0, cancelled = false }) {
  return (
    <ol className="timeline">
      {steps.map((s, i) => {
        const state = i === current ? (cancelled ? 'cancelled' : 'current') : i < current ? 'done' : 'future';
        const text = state === 'cancelled' ? 'Cancelled' : s;
        return (
          <li key={s} className={`tl-step ${state}`} aria-current={i === current ? 'step' : undefined}>
            <span className="tl-dot">
              {state === 'done' && <Check size={14} strokeWidth={3} aria-hidden="true" />}
              {state === 'cancelled' && <X size={14} strokeWidth={3} aria-hidden="true" />}
              {state === 'current' && <span className="tl-core" />}
            </span>
            <span className="tl-label">{text}</span>
          </li>
        );
      })}
    </ol>
  );
}
