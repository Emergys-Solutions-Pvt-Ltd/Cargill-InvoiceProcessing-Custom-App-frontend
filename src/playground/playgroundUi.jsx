import React from 'react';

/*
 * Layout helpers of the playground sections. Developer tool: the sample text is English and not translated;
 * the components' own texts (Pager, placeholders, aria labels ...) follow the EN / ES switch of the header.
 */

/** A titled block of the page: one per component group. `id` is the anchor of the side menu. */
export const Section = ({ id, title, note, children }) => (
  <section id={id} className="scroll-mt-20 border-b border-(--border-color) py-8 last:border-b-0">
    <h2 className="text-[20px] font-semibold text-(--text-primary)">{title}</h2>
    {note && <p className="mt-1 max-w-[760px] text-[13px] text-(--text-secondary)">{note}</p>}
    <div className="mt-5 flex flex-col gap-6">{children}</div>
  </section>
);

/** One example: a small caption above a white panel holding the component(s). */
export const Demo = ({ title, children, className = '' }) => (
  <div>
    <h3 className="mb-2 text-[12px] font-medium uppercase tracking-wide text-(--text-secondary)">{title}</h3>
    <div className={`rounded-[8px] border border-(--border-color) bg-white p-5 ${className}`}>{children}</div>
  </div>
);

/** Items in a wrapping row with an even gap. */
export const Row = ({ children, className = '' }) => (
  <div className={`flex flex-wrap items-center gap-3 ${className}`}>{children}</div>
);
