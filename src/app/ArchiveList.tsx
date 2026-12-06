import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { strings } from "@/shared/strings";
import { describeError } from "./useLoad";

export function ArchiveList({
  label,
  items,
  onRestore,
}: {
  label: string;
  items: { id: string; name: string }[];
  onRestore: (id: string) => Promise<void>;
}) {
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (items.length === 0) return null;

  const restore = async (id: string) => {
    setRestoring(true);
    setError(null);
    try {
      await onRestore(id);
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <details className="rounded-xl border border-neutral-200 px-3 text-sm">
      <summary className="min-h-12 cursor-pointer py-3 font-semibold">{label}</summary>
      {error && (
        <p role="alert" className="pb-2">
          {error}
        </p>
      )}
      <ul className="divide-y divide-neutral-200">
        {items.map(({ id, name }) => (
          <li key={id} className="flex items-center justify-between gap-2 py-1.5">
            <span className="min-w-0 wrap-anywhere">{name}</span>
            <Button
              type="button"
              variant="outline"
              size="compact"
              className="shrink-0 border-neutral-300"
              aria-label={`${strings.restore} ${name}`}
              disabled={restoring}
              onClick={() => void restore(id)}
            >
              <Icon name="restore" className="size-4" />
              {strings.restore}
            </Button>
          </li>
        ))}
      </ul>
    </details>
  );
}
