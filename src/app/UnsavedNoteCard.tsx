import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { strings } from "@/shared/strings";
import { useUnsavedChanges } from "./pwa/hooks";
import { markClean, markDirty } from "./pwa/unsavedChanges";

export function UnsavedNoteCard() {
  const dirty = useUnsavedChanges();
  const [note, setNote] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => markClean, []);

  const onChange = (value: string) => {
    setNote(value);
    setJustSaved(false);
    if (value !== savedNote) markDirty();
    else markClean();
  };

  const onSave = () => {
    setSavedNote(note);
    setJustSaved(true);
    markClean();
  };

  const onDiscard = () => {
    setNote(savedNote);
    markClean();
  };

  return (
    <section className="space-y-3 rounded-md border-2 border-black p-4" aria-labelledby="note-title">
      <h3 id="note-title" className="text-xl font-bold">
        {strings.unsavedTitle}
      </h3>
      <p>{strings.unsavedHint}</p>
      <label className="block text-lg font-semibold" htmlFor="note-text">
        {strings.unsavedLabel}
      </label>
      <textarea
        id="note-text"
        className="min-h-32 w-full rounded-md border-2 border-black p-3 text-lg"
        value={note}
        onChange={(event) => onChange(event.target.value)}
      />
      {dirty && (
        <p role="status" className="font-bold" data-testid="unsaved-badge">
          {strings.unsavedBadge}
        </p>
      )}
      {justSaved && !dirty && <p role="status">{strings.unsavedSaved}</p>}
      <div className="flex gap-3">
        <Button type="button" onClick={onSave} disabled={!dirty}>
          {strings.unsavedSave}
        </Button>
        <Button type="button" variant="outline" onClick={onDiscard} disabled={!dirty}>
          {strings.unsavedDiscard}
        </Button>
      </div>
    </section>
  );
}
