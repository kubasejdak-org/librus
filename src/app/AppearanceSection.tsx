import { useState, type SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import { getThemeColors } from "@/features/school/theme";
import { updateSettings } from "@/infrastructure/database/schoolRepository";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";

export function AppearanceSection() {
  const { db, settings, reloadSettings } = useApp();
  const saved = getThemeColors(settings);
  const [picked, setPicked] = useState<Partial<typeof saved>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const colors = { ...saved, ...picked };
  const changed = colors.primary !== saved.primary || colors.light !== saved.light;
  useUnsavedForm(changed);

  const save = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!changed || saving) return;
    setSaving(true);
    setError(false);
    try {
      await updateSettings(db, { themeColor: colors.primary, themeLightColor: colors.light });
      await reloadSettings();
      setPicked({});
      setMessage(strings.saved);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="space-y-3" aria-labelledby="appearance-title" onSubmit={save}>
      <h3 id="appearance-title" className="text-xl font-bold">
        {strings.appearance}
      </h3>
      <div className="flex flex-wrap gap-4">
        {(
          [
            ["primary", strings.themeColor],
            ["light", strings.themeLightColor],
          ] as const
        ).map(([field, label]) => (
          <label key={field} className="flex flex-col items-start gap-1 text-sm font-semibold">
            {label}
            <input
              className="h-12 w-18 cursor-pointer rounded-lg border border-theme-line bg-theme-soft p-1"
              type="color"
              value={colors[field]}
              disabled={saving}
              onChange={(event) => {
                const value = event.target.value;
                setPicked((previous) => ({ ...previous, [field]: value }));
                setMessage("");
                setError(false);
              }}
            />
          </label>
        ))}
      </div>
      <Button type="submit" size="compact" aria-label={strings.saveThemeColor} disabled={!changed || saving}>
        {strings.save}
      </Button>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{strings.genericError}</p>}
    </form>
  );
}
