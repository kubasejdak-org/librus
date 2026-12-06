import { useEffect, useState, type SyntheticEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { clearPin, setPin, type PinKind } from "@/features/auth/authService";
import type { SchoolYear } from "@/features/school/types";
import { validateRequiredName, validateYearDates } from "@/features/school/validation";
import {
  backupFileName,
  BackupError,
  createBackup,
  parseBackupText,
  restoreBackup,
} from "@/infrastructure/backup/backup";
import {
  getSession,
  getYear,
  updateSessionName,
  updateSettings,
  updateYear,
} from "@/infrastructure/database/schoolRepository";
import { organizationStrings } from "@/shared/organizationStrings";
import { yearStrings } from "@/shared/yearStrings";
import { strings } from "@/shared/strings";
import { AppearanceSection } from "./AppearanceSection";
import { ResetSection } from "./ResetSection";
import { useApp } from "./context";
import { PinForm } from "./PinForm";
import { ParentGate } from "./ParentGate";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { StatusPanel } from "./StatusPanel";

const inputClass = "min-h-14 w-full rounded-xl border-2 border-black px-3 text-lg";

function SchoolSection() {
  const { db, settings } = useApp();
  const [original, setOriginal] = useState<{ name: string; year: SchoolYear } | null>(null);
  const [name, setName] = useState("");
  const [label, setLabel] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getSession(db, settings.activeSessionId), getYear(db, settings.activeYearId)]).then(
      ([session, year]) => {
        if (!session || !year) return setError(strings.genericError);
        setOriginal({ name: session.name, year });
        setName(session.name);
        setLabel(year.label);
        setStart(year.startDate);
        setEnd(year.endDate);
      },
      () => setError(strings.genericError),
    );
  }, [db, settings.activeSessionId, settings.activeYearId]);

  const dirty =
    original !== null &&
    (name !== original.name ||
      label !== original.year.label ||
      start !== original.year.startDate ||
      end !== original.year.endDate);
  useUnsavedForm(dirty);

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!original) return;
    const validName = validateRequiredName(name, strings.schoolNameRequired);
    const validLabel = validateRequiredName(label, strings.yearLabelRequired);
    const dates = validateYearDates(start, end);
    if (!validName.ok) return setError(validName.error);
    if (!validLabel.ok) return setError(validLabel.error);
    if (!dates.ok) return setError(dates.error);
    try {
      await updateSessionName(db, settings.activeSessionId, validName.value);
      await updateYear(db, settings.activeYearId, {
        label: validLabel.value,
        startDate: dates.value.start,
        endDate: dates.value.end,
      });
      setOriginal({
        name: validName.value,
        year: { ...original.year, label: validLabel.value, startDate: start, endDate: end },
      });
      setName(validName.value);
      setLabel(validLabel.value);
      setError(null);
      setMessage(strings.saved);
    } catch {
      setError(strings.genericError);
    }
  };

  return (
    <form className="space-y-3" onSubmit={onSubmit} aria-labelledby="school-title">
      <h3 id="school-title" className="text-xl font-bold">
        {strings.schoolSection}
      </h3>
      <label className="block text-lg font-semibold" htmlFor="school-name">
        {strings.schoolName}
      </label>
      <input id="school-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
      <label className="block text-lg font-semibold" htmlFor="year-label">
        {strings.yearLabel}
      </label>
      <input id="year-label" className={inputClass} value={label} onChange={(e) => setLabel(e.target.value)} />
      <label className="block text-lg font-semibold" htmlFor="year-start">
        {strings.yearStart}
      </label>
      <input
        id="year-start"
        type="date"
        className={inputClass}
        value={start}
        onChange={(e) => setStart(e.target.value)}
      />
      <label className="block text-lg font-semibold" htmlFor="year-end">
        {strings.yearEnd}
      </label>
      <input id="year-end" type="date" className={inputClass} value={end} onChange={(e) => setEnd(e.target.value)} />
      {error && <p role="alert">{error}</p>}
      {message && !dirty && <p role="status">{message}</p>}
      <Button type="submit" disabled={!dirty}>
        {strings.save}
      </Button>
    </form>
  );
}

// Setting a PIN must not lock out the person who just set it.
function PinSection() {
  const { db, settings, reloadSettings, unlock, unlockParent } = useApp();
  const [kind, setKind] = useState<PinKind>("user");

  const state = (pinKind: PinKind) => {
    const set = pinKind === "user" ? settings.userPin : settings.parentPin;
    return (pinKind === "user" ? strings.userPinState : strings.parentPinState)[set ? "set" : "unset"];
  };

  return (
    <section className="space-y-4" aria-labelledby="pin-title">
      <h3 id="pin-title" className="text-xl font-bold">
        {strings.pinSection}
      </h3>
      <p>{strings.pinForgottenNote}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button className="px-2" variant={kind === "user" ? "default" : "outline"} onClick={() => setKind("user")}>
          {strings.userPinTab}
        </Button>
        <Button className="px-2" variant={kind === "parent" ? "default" : "outline"} onClick={() => setKind("parent")}>
          {strings.parentPinTab}
        </Button>
      </div>
      <p data-testid="pin-state">{state(kind)}</p>
      <PinForm
        key={kind}
        title={kind === "user" ? strings.newUserPin : strings.newParentPin}
        label={strings.pinLabel}
        submitLabel={strings.setPin}
        onSubmit={async (pin) => {
          await setPin(db, kind, pin);
          if (kind === "user") unlock();
          else unlockParent();
          await reloadSettings();
          return null;
        }}
      />
      {(kind === "user" ? settings.userPin : settings.parentPin) && (
        <Button
          variant="outline"
          onClick={async () => {
            await clearPin(db, kind);
            await reloadSettings();
          }}
        >
          {strings.clearPin}
        </Button>
      )}
    </section>
  );
}

function BackupSection() {
  const { db, settings, reloadSettings } = useApp();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ReturnType<typeof parseBackupText> | null>(null);

  const onExport = async () => {
    try {
      const backup = await createBackup(db, __BUILD_ID__);
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = backupFileName(new Date());
      link.click();
      URL.revokeObjectURL(url);
      await updateSettings(db, { lastBackupAt: backup.exportedAt });
      await reloadSettings();
      setError(null);
      setMessage(strings.exportDone);
    } catch (caught) {
      setMessage(null);
      setError(caught instanceof BackupError ? caught.message : strings.genericError);
    }
  };

  const onFile = async (file: File | undefined) => {
    setMessage(null);
    setPending(null);
    if (!file) return;
    try {
      setPending(parseBackupText(await file.text()));
      setError(null);
    } catch (caught) {
      setError(caught instanceof BackupError ? caught.message : strings.genericError);
    }
  };

  const onConfirmImport = async () => {
    if (!pending) return;
    try {
      await restoreBackup(db, pending);
      setPending(null);
      setError(null);
      setMessage(strings.importDone);
      await reloadSettings();
    } catch {
      setError(strings.genericError);
    }
  };

  return (
    <section className="space-y-3" aria-labelledby="backup-title">
      <h3 id="backup-title" className="text-xl font-bold">
        {strings.backupSection}
      </h3>
      <p>
        {strings.lastBackup}:{" "}
        <span data-testid="last-backup">
          {settings.lastBackupAt ? new Date(settings.lastBackupAt).toLocaleString("pl-PL") : strings.noBackupYet}
        </span>
      </p>
      <Button onClick={onExport}>{strings.exportBackup}</Button>
      <div className="space-y-2">
        <label className="block text-lg font-semibold" htmlFor="backup-file">
          {strings.importFile}
        </label>
        <input
          id="backup-file"
          type="file"
          accept="application/json,.json"
          className="block min-h-12 text-lg"
          onChange={(event) => {
            void onFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {pending && (
        <div
          className="space-y-3 rounded-2xl border-2 border-black p-4"
          role="alertdialog"
          aria-label={strings.importBackup}
        >
          <p className="text-lg">{strings.importConfirm}</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={onConfirmImport}>{strings.importConfirmYes}</Button>
            <Button variant="outline" onClick={() => setPending(null)}>
              {strings.cancel}
            </Button>
          </div>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </section>
  );
}

function DevFixtures() {
  const { db, settings } = useApp();
  if (!import.meta.env.DEV) return null;
  return (
    <Button
      variant="outline"
      onClick={async () => {
        const { addSampleData } = await import("@/infrastructure/database/devFixtures");
        await addSampleData(db, settings.activeYearId);
      }}
    >
      {strings.devFixtures}
    </Button>
  );
}

export function SettingsPage() {
  return (
    <ParentGate>
      <main className="space-y-8">
        <h2 className="text-3xl font-bold">{strings.settingsTitle}</h2>
        <AppearanceSection />
        <SchoolSection />
        <PinSection />
        <section className="space-y-3" aria-labelledby="contacts-title">
          <h3 id="contacts-title" className="text-xl font-bold">
            {organizationStrings.contactsTitle}
          </h3>
          <Button asChild variant="outline">
            <Link to="/ustawienia/kontakty">{organizationStrings.contactsLink}</Link>
          </Button>
        </section>
        <section className="space-y-3" aria-labelledby="year-title">
          <h3 id="year-title" className="text-xl font-bold">
            {yearStrings.yearTitle}
          </h3>
          <Button asChild variant="outline">
            <Link to="/nowy-rok">{yearStrings.nextYearLink}</Link>
          </Button>
        </section>
        <BackupSection />
        <ResetSection />
        <section className="space-y-3" aria-labelledby="info-title">
          <h3 id="info-title" className="text-xl font-bold">
            {strings.appInfoSection}
          </h3>
          <StatusPanel />
          <DevFixtures />
        </section>
      </main>
    </ParentGate>
  );
}
