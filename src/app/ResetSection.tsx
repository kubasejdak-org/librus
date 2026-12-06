import { useState, type SyntheticEvent } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { validatePin } from "@/features/school/validation";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { describeError } from "./useLoad";

export function ResetSection() {
  const { settings, resetData } = useApp();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(confirming);

  const confirm = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (busy) return;
    const valid = validatePin(pin);
    if (!valid.ok) return setError(valid.error);
    setBusy(true);
    setError(null);
    try {
      await resetData(valid.value);
      void navigate("/", { replace: true });
    } catch (caught) {
      setError(describeError(caught));
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3" aria-labelledby="reset-title">
      <h3 id="reset-title" className="text-xl font-bold">
        {strings.resetTitle}
      </h3>
      {!confirming || !settings.parentPin ? (
        <>
          {!settings.parentPin && <p className="text-sm">{strings.resetNeedsPin}</p>}
          <Button
            type="button"
            size="compact"
            variant="danger"
            disabled={!settings.parentPin}
            onClick={() => setConfirming(true)}
          >
            <Icon name="trash" className="size-4" />
            {strings.resetStart}
          </Button>
        </>
      ) : (
        <form className="space-y-3 rounded-xl border border-red-300 bg-red-50 p-4" onSubmit={confirm}>
          <p>{strings.resetNote}</p>
          <label className="block text-sm font-semibold" htmlFor="reset-pin">
            {strings.parentPinLabel}
          </label>
          <input
            id="reset-pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            autoFocus
            className="min-h-12 w-32 rounded-lg border border-neutral-400 bg-white px-3 text-base tracking-widest"
            value={pin}
            disabled={busy}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
          />
          {error && <p role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="compact"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setConfirming(false);
                setPin("");
                setError(null);
              }}
            >
              {strings.cancel}
            </Button>
            <Button type="submit" size="compact" variant="danger" disabled={busy}>
              {strings.resetConfirm}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
