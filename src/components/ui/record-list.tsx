import type { ReactNode } from "react";

export function RecordList({ children, header, testId }: { children: ReactNode; header?: ReactNode; testId?: string }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white">
      {header}
      <ul className="divide-y divide-neutral-200" data-testid={testId}>
        {children}
      </ul>
    </div>
  );
}

export function ListEmpty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-neutral-300 p-4 text-sm text-neutral-700">{children}</p>;
}
