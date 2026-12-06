import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { strings } from "@/shared/strings";
import { describeError } from "./useLoad";
import { useApp } from "./context";

export function RemoveDialog({
  title,
  note,
  onConfirm,
  onClose,
}: {
  title: string;
  note: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { isLocked } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    if (isLocked) return;
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, [isLocked]);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (caught) {
      setError(describeError(caught));
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="remove-title"
      aria-describedby="remove-note"
      className="m-auto w-[calc(100%-2rem)] max-w-md space-y-3 rounded-2xl border border-neutral-200 p-4 text-black shadow-xl backdrop:bg-black/40"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <h2 id="remove-title" className="text-lg font-semibold wrap-anywhere">
        {title}
      </h2>
      <p id="remove-note" className="text-sm text-neutral-700">
        {note}
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" size="compact" variant="outline" autoFocus disabled={busy} onClick={onClose}>
          {strings.cancel}
        </Button>
        <Button type="button" size="compact" variant="danger" disabled={busy} onClick={() => void confirm()}>
          {strings.remove}
        </Button>
      </div>
    </dialog>
  );
}
