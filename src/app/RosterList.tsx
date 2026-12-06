import type { ReactNode } from "react";
import { Link } from "react-router";
import { ListEmpty, RecordList } from "@/components/ui/record-list";
import { Icon } from "@/components/ui/icons";
import type { RosterEntry } from "@/features/school/types";
import { strings } from "@/shared/strings";

export function RosterList({
  roster,
  actions,
}: {
  roster: RosterEntry[];
  actions?: (entry: RosterEntry) => ReactNode;
}) {
  if (roster.length === 0) return <ListEmpty>{strings.rosterEmpty}</ListEmpty>;

  return (
    <RecordList
      testId="roster"
      header={
        <div
          aria-hidden="true"
          className="flex items-center gap-2 rounded-t-xl bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-600"
        >
          <span className="w-8 text-center">{strings.rosterNumber}</span>
          {strings.rosterName}
        </div>
      }
    >
      {roster.map((entry) => (
        <li key={entry.enrollment.id} className="flex items-center gap-1 px-2">
          <Link
            to={`/klasy/${entry.enrollment.classId}/uczniowie/${entry.enrollment.id}`}
            className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-2 text-sm font-medium hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
          >
            <span className="w-8 shrink-0 rounded-md bg-theme-soft py-1 text-center text-xs font-semibold break-all text-on-theme-soft tabular-nums">
              <span className="sr-only">{strings.registerNumber} </span>
              {entry.enrollment.registerNumber}
            </span>
            <span className="flex-1 wrap-anywhere">
              {entry.student.lastName} {entry.student.firstName}
            </span>
            {!actions && <Icon name="next" className="size-4 shrink-0 text-neutral-500" />}
          </Link>
          {actions?.(entry)}
        </li>
      ))}
    </RecordList>
  );
}
