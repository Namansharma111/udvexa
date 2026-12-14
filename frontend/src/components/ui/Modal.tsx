import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({ open, onClose, title, description, children, wide }: {
  open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const isOpen = useRef(open);
  isOpen.current = open;
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onClose(); } }}
      // Browsers may close a dialog on Escape without a cancel event. Keep the page's state in step when they do.
      onClose={(e) => { if (e.target === ref.current && isOpen.current) onClose(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      aria-label={title}
      className={`w-[calc(100%-2rem)] overflow-hidden rounded-xl bg-white text-ink ${wide ? 'max-w-3xl' : 'max-w-xl'}`}
    >
      <div className="relative max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-6">
          <div>
            <h2 className="text-[1.75rem]">{title}</h2>
            {description && <p className="mt-2 text-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-md text-muted hover:bg-mist hover:text-navy">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
