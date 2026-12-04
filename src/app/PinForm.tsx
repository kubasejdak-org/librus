import { useState, type SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import { validatePin } from "@/features/school/validation";
import { useUnsavedForm } from "./pwa/useUnsavedForm";

interface PinFormProps {
  title: string;
  label: string;
  submitLabel: string;
  onSubmit: (pin: string) => Promise<string | null>;
}

// Asks for a four-digit PIN and reports an error message returned by `onSubmit`.
export function PinForm({ title, label, submitLabel, onSubmit }: PinFormProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(pin.length > 0);

  const handle = async (event: SyntheticEvent) => {
    event.preventDefault();
    const valid = validatePin(pin);
    if (!valid.ok) {
      setError(valid.error);
      return;
    }
    const message = await onSubmit(valid.value);
    setError(message);
    if (!message) setPin("");
  };

  return (
    <form className="space-y-3" onSubmit={handle}>
      <h2 className="text-3xl font-bold">{title}</h2>
      <label className="block text-lg font-semibold" htmlFor="pin-input">
        {label}
      </label>
      <input
        id="pin-input"
        className="min-h-12 w-40 rounded-2xl border-2 border-black px-3 text-center text-2xl tracking-widest"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={4}
        value={pin}
        onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
      />
      {error && <p role="alert">{error}</p>}
      <div>
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
