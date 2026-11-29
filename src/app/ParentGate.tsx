import type { ReactNode } from "react";
import { checkPin } from "@/features/auth/authService";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { PinForm } from "./PinForm";

// Shows its children only after the parent PIN was entered (or when no parent PIN is set).
export function ParentGate({ children }: { children: ReactNode }) {
  const { settings, parentUnlocked, unlockParent } = useApp();
  if (!settings.parentPin || parentUnlocked) return <>{children}</>;
  return (
    <main className="max-w-md">
      <p className="mb-4 text-lg">{strings.parentGateBody}</p>
      <PinForm
        title={strings.parentGateTitle}
        label={strings.parentPinLabel}
        submitLabel={strings.confirm}
        onSubmit={async (pin) => {
          if (await checkPin(settings, "parent", pin)) {
            unlockParent();
            return null;
          }
          return strings.wrongPin;
        }}
      />
    </main>
  );
}
