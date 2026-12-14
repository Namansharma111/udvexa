import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';

type Kind = 'success' | 'error';
interface Toast { id: number; text: string; kind: Kind }
const Context = createContext<(text: string, kind?: Kind) => void>(() => {});
export const useToast = () => use(Context);

let nextId = 1;
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((text: string, kind: Kind = 'success') => {
    const id = nextId++;
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <Context value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-[100] flex flex-col items-center gap-2">
        {toasts.map(({ id, text, kind }) => (
          <div key={id} className="pointer-events-auto flex max-w-md items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 shadow-sheet">
            {kind === 'success' ? <CircleCheck className="size-5 shrink-0 text-success" /> : <CircleAlert className="size-5 shrink-0 text-danger" />}
            <span>{text}</span>
          </div>
        ))}
      </div>
    </Context>
  );
}
