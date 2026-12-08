import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';

const FeedbackContext = createContext(null);

// "Are you sure?" in the app's own style. The browser's <dialog> keeps the keyboard focus
// inside it, and gives it back to the button that opened it.
function ConfirmDialog({ title, text, action, cancel = 'Cancel', danger = true, onAnswer }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  const answer = (yes) => {
    ref.current.close();
    onAnswer(yes);
  };

  return (
    <dialog
      ref={ref} className="confirm" aria-labelledby="confirm-title"
      onCancel={(e) => { e.preventDefault(); answer(false); }}
      onClick={(e) => { if (e.target === ref.current) answer(false); }}
    >
      <div className="confirm-body">
        <h2 id="confirm-title">{title}</h2>
        {text && <p>{text}</p>}
        <div className="actions">
          <Button onClick={() => answer(false)}>{cancel}</Button>
          <Button variant={danger ? 'danger-solid' : 'primary'} onClick={() => answer(true)}>{action}</Button>
        </div>
      </div>
    </dialog>
  );
}

// Gives every page two things, through useFeedback():
//   toast('Dish saved')                       a short message that goes away by itself
//   await ask({ title, text, action })        a question; resolves to true or false
export function FeedbackProvider({ children }) {
  const [message, setMessage] = useState(null);
  const [question, setQuestion] = useState(null);

  const toast = useCallback((text) => setMessage({ text, id: Date.now() }), []);
  const ask = useCallback((options) => new Promise((resolve) => { setQuestion({ ...options, resolve }); }), []);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [message]);

  const value = useMemo(() => ({ toast, ask }), [toast, ask]);
  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <div className="toast-area no-print" role="status">
        {message && <p key={message.id} className="toast"><CircleCheck size={20} aria-hidden="true" />{message.text}</p>}
      </div>
      {question && (
        <ConfirmDialog {...question} onAnswer={(yes) => { setQuestion(null); question.resolve(yes); }} />
      )}
    </FeedbackContext.Provider>
  );
}

export const useFeedback = () => useContext(FeedbackContext);
