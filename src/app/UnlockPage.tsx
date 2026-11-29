import { checkPin } from "@/features/auth/authService";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { PinForm } from "./PinForm";

export function UnlockPage() {
  const { settings, unlock } = useApp();
  return (
    <main className="mx-auto max-w-md p-4">
      <h1 className="mb-6 text-3xl font-bold">{strings.appName}</h1>
      <PinForm
        title={strings.unlockTitle}
        label={strings.pinLabel}
        submitLabel={strings.unlock}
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
