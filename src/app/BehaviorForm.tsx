import { useState, type SyntheticEvent } from "react";
import { Button } from "@/components/ui/button";
import { SelectField, TextAreaField, TextField } from "@/components/ui/fields";
import { toDateString } from "@/features/diary/dates";
import type { BehaviorEntry, BehaviorKind } from "@/features/diary/types";
import { addBehavior, updateBehavior } from "@/infrastructure/database/diaryRepository";
import { diaryStrings as t } from "@/shared/diaryStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { describeError } from "./useLoad";

export function BehaviorForm({
  enrollmentId,
  editing = null,
  onDone,
  onCancel,
}: {
  enrollmentId: string;
  editing?: BehaviorEntry | null;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const { db } = useApp();
  const [kind, setKind] = useState<BehaviorKind>(editing?.kind ?? "remark");
  const [date, setDate] = useState(editing?.date ?? toDateString(new Date()));
  const [text, setText] = useState(editing?.text ?? "");
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(editing !== null || text !== "");

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    try {
      if (editing) await updateBehavior(db, editing.id, { kind, date, text });
      else await addBehavior(db, enrollmentId, { kind, date, text });
      onDone();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  const suffix = editing ? `-${editing.id}` : "";
  return (
    <form className="space-y-3 rounded-2xl border-2 border-black p-4" onSubmit={onSubmit}>
      <SelectField
        id={`behavior-kind${suffix}`}
        label={t.kind}
        value={kind}
        onChange={(v) => setKind(v as BehaviorKind)}
      >
        <option value="remark">{t.remark}</option>
        <option value="praise">{t.praise}</option>
      </SelectField>
      <TextField id={`behavior-date${suffix}`} label={t.date} type="date" value={date} onChange={setDate} />
      <TextAreaField id={`behavior-text${suffix}`} label={t.behaviorText} value={text} onChange={setText} />
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit">{editing ? t.saveBehavior : t.addBehavior}</Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            {strings.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}
