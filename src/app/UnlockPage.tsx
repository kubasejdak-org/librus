import { checkPin } from "@/features/auth/authService";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { PinForm } from "./PinForm";

export function UnlockPage() {
  const { settings, unlock } = useApp();
  return (
    <main className="grid min-h-dvh place-items-center px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <PinForm
        title={strings.unlockTitle}
        label={strings.pinLabel}
        submitLabel={strings.unlock}
        keypad
        onSubmit={async (pin) => {
          if (await checkPin(settings, "user", pin)) {
            unlock();
            return null;
          }
          return strings.wrongPin;
        }}
      />
    </main>
  );
}
