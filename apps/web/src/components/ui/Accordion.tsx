import { useId, useState } from 'react';
import { Plus } from 'lucide-react';

function Item({ question, answer, open, onToggle }: { question: string; answer: string; open: boolean; onToggle: () => void }) {
  const id = useId();
  return (
    <li className="border-b border-line">
      <h3 className="!text-[1.125rem] !leading-snug !font-semibold !tracking-normal" style={{ fontStretch: '100%' }}>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className="flex w-full items-center justify-between gap-6 py-5 text-left hover:text-royal">
          {question}
          <Plus className={`size-5 shrink-0 text-royal transition-transform duration-200 ${open ? 'rotate-45' : ''}`} aria-hidden />
        </button>
      </h3>
      <div id={id} inert={!open} className={`grid transition-[grid-template-rows] duration-200 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden"><p className="max-w-[62ch] pb-6">{answer}</p></div>
      </div>
    </li>
  );
}

export function Accordion({ items }: { items: { id: string; question: string; answer: string }[] }) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null);
  return (
    <ul className="border-t border-line">
      {items.map((i) => <Item key={i.id} {...i} open={open === i.id} onToggle={() => setOpen(open === i.id ? null : i.id)} />)}
    </ul>
  );
}
