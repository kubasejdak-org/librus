import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

const inputClass = "min-h-14 w-full rounded-xl border-2 border-black bg-white px-3 text-xl";

interface FieldProps {
  id: string;
  label: string;
}

export function TextField({
  id,
  label,
  value,
  onChange,
  type = "text",
  list,
}: FieldProps & { value: string; onChange: (value: string) => void; type?: string; list?: string }) {
  return (
    <div className="min-w-0">
      <label className="block text-xl font-semibold" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        list={list}
        className={inputClass}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  children,
}: FieldProps & { value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label className="block text-xl font-semibold" htmlFor={id}>
        {label}
      </label>
      <select id={id} className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </div>
  );
}

export function TextAreaField({
  id,
  label,
  value,
  onChange,
}: FieldProps & { value: string; onChange: (value: string) => void }) {
  return (
    <div className="min-w-0">
      <label className="block text-xl font-semibold" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className={`${inputClass} min-h-24 py-2`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

// Two-step delete: the first press asks for confirmation.
export function DeleteButton({
  label,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: {
  label: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button type="button" variant="outline" onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  }
  return (
    <span className="inline-flex flex-wrap gap-2">
      <Button type="button" onClick={onConfirm}>
        {confirmLabel}
      </Button>
      <Button type="button" variant="outline" onClick={() => setAsking(false)}>
        {cancelLabel}
      </Button>
    </span>
  );
}
