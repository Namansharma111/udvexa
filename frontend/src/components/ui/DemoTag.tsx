import type { ReactNode } from 'react';

/** Marks content that Udvexa still has to replace. Switch it off from the admin dashboard. */
export const DemoTag = ({ children }: { children: ReactNode }) => <span className="inline-block rounded bg-[#fef3c7] px-2 py-0.5 text-sm leading-6 font-medium whitespace-nowrap text-[#92400e]">{children}</span>;
