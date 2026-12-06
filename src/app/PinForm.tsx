import { useId, useState, type SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icons";
import { validatePin } from "@/features/school/validation";
import { strings } from "@/shared/strings";
import { useUnsavedForm } from "./pwa/useUnsavedForm";

interface PinFormProps {
  title: string;
  label: string;
  submitLabel: string;
  keypad?: boolean;
  onSubmit: (pin: string) => Promise<string | null>;
}

const digits = [..."1234567890"];

// Asks for a four-digit PIN and reports an error message returned by onSubmit.
export function PinForm({ title, label, submitLabel, keypad = false, onSubmit }: PinFormProps) {
  const inputId = useId();
  const errorId = useId();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useUnsavedForm(pin.length > 0);

  const handle = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (busy) return;
    const valid = validatePin(pin);
    if (!valid.ok) {
      setError(valid.error);
      return;
    }
    setBusy(true);
    try {
      const message = await onSubmit(valid.value);
      setError(message);
      if (!message || keypad) setPin("");
    } catch {
      setError(strings.genericError);
    } finally {
      setBusy(false);
    }
  };

  const input = (
    <input
      id={inputId}
      className={
        keypad
          ? "min-h-12 w-full rounded-xl border border-theme-line bg-neutral-50 px-3 text-center text-2xl tracking-[0.32em] indent-[0.32em] placeholder:text-neutral-500 focus-visible:outline-2 focus-visible:outline-offset-2"
          : "min-h-12 w-40 rounded-2xl border-2 border-black px-3 text-center text-2xl tracking-widest"
      }
      type="password"
      inputMode={keypad ? "none" : "numeric"}
      autoComplete="off"
      maxLength={4}
      autoFocus={keypad}
      placeholder={keypad ? "····" : undefined}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId : undefined}
      readOnly={busy}
      value={pin}
      onChange={(event) => {
        setPin(event.target.value.replace(/\D/g, ""));
        if (keypad) setError(null);
      }}
    />
  );
  const errorMessage = error && (
    <p id={errorId} role="alert">
      {error}
    </p>
  );

  if (!keypad) {
    return (
      <form className="space-y-3" onSubmit={handle}>
        <h2 className="text-3xl font-bold">{title}</h2>
        <label className="block text-lg font-semibold" htmlFor={inputId}>
          {label}
        </label>
        {input}
        {errorMessage}
        <div>
          <Button type="submit" disabled={busy}>
            {submitLabel}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form
      className="w-full max-w-[360px] space-y-3 rounded-2xl border border-theme-line/50 bg-white p-4 text-center shadow-sm sm:p-6"
      onSubmit={handle}
    >
      <div className="mx-auto grid size-12 place-items-center rounded-xl bg-theme-soft text-on-theme-soft">
        <Icon name="lock" className="size-6" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <label className="sr-only" htmlFor={inputId}>
        {label}
      </label>
      {input}
      <div className="min-h-5 text-sm text-red-800">{errorMessage}</div>
      <div role="group" aria-label={strings.numericKeypad} className="grid grid-cols-3 gap-2">
        {digits.map((digit) => (
          <Button
            key={digit}
            type="button"
            size="compact"
            variant="outline"
            className={digit === "0" ? "col-start-2 text-lg" : "text-lg"}
            disabled={busy}
            aria-disabled={pin.length === 4}
            onClick={() => {
              if (pin.length >= 4) return;
              setPin((value) => (value.length < 4 ? value + digit : value));
              setError(null);
            }}
          >
            {digit}
          </Button>
        ))}
        <Button
          type="button"
          size="compact"
          variant="outline"
          aria-label={strings.eraseDigit}
          disabled={busy || pin.length === 0}
          onClick={() => {
            setPin((value) => value.slice(0, -1));
            setError(null);
          }}
        >
          <Icon name="backspace" className="size-5" />
        </Button>
      </div>
      <Button type="submit" size="compact" className="w-full" disabled={busy}>
        {submitLabel}
      </Button>
    </form>
  );
}
