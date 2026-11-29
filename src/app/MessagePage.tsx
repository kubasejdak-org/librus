import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { SelectField, TextAreaField, TextField } from "@/components/ui/fields";
import { toDateString } from "@/features/diary/dates";
import { composeMessage, MESSAGE_KIND_LABELS } from "@/features/messaging/compose";
import { buildMailto, MAILTO_LENGTH_WARNING, splitRecipients } from "@/features/messaging/mailto";
import type { MessageKind } from "@/features/organization/types";
import { listEnrollmentGrades } from "@/infrastructure/database/diaryRepository";
import {
  listAssessments,
  listHomework,
  listMessagePreparations,
  recordMessagePreparation,
  resolveRecipients,
} from "@/infrastructure/database/organizationRepository";
import { organizationStrings as t } from "@/shared/organizationStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { useClassData } from "./useClassData";
import { useLoad } from "./useLoad";

const KINDS = Object.keys(MESSAGE_KIND_LABELS) as MessageKind[];

function isKind(value: string | null): value is MessageKind {
  return KINDS.includes(value as MessageKind);
}

export function MessagePage() {
  const { classId = "" } = useParams();
  const [params] = useSearchParams();
  const { db } = useApp();
  const classData = useClassData(classId);

  const initialKind = params.get("typ");
  const initialStudent = params.get("uczen");
  const [kind, setKind] = useState<MessageKind>(isKind(initialKind) ? initialKind : "general");
  const [wholeClass, setWholeClass] = useState(!initialStudent);
  const [chosen, setChosen] = useState<string[]>(initialStudent ? [initialStudent] : []);
  const [supplySubject, setSupplySubject] = useState("");
  const [subjectEdit, setSubjectEdit] = useState<string | null>(null);
  const [bodyEdit, setBodyEdit] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ addresses: string[]; withoutAddress: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const roster = classData.data?.roster ?? [];
  const selectedEnrollments = wholeClass ? roster.map((entry) => entry.enrollment.id) : chosen;
  const singleEnrollment = selectedEnrollments.length === 1 ? selectedEnrollments[0] : null;

  const context = useLoad(async () => {
    const [homework, assessments, grades, history] = await Promise.all([
      listHomework(db, classId),
      listAssessments(db, classId),
      singleEnrollment ? listEnrollmentGrades(db, singleEnrollment) : Promise.resolve([]),
      listMessagePreparations(db),
    ]);
    return { homework, assessments, grades, history };
  }, [db, classId, singleEnrollment]);

  useUnsavedForm(subjectEdit !== null || bodyEdit !== null);

  if (!classData.data || !context.data) return <p>{strings.loading}</p>;
  const { schoolClass, subjects } = classData.data;
  if (!schoolClass) return <p>{strings.classNotFound}</p>;
  const subjectName = (id: string) => subjects.find((item) => item.id === id)?.name ?? "?";

  const single = singleEnrollment ? roster.find((entry) => entry.enrollment.id === singleEnrollment) : undefined;
  const composed = composeMessage(kind, {
    className: schoolClass.name,
    subjectName,
    today: toDateString(new Date()),
    studentName: single ? `${single.student.firstName} ${single.student.lastName}` : null,
    grades: context.data.grades,
    homework: context.data.homework,
    assessments: context.data.assessments,
    supplySubjectName: supplySubject ? subjectName(supplySubject) : null,
  });
  const subject = subjectEdit ?? composed.subject;
  const body = bodyEdit ?? composed.body;

  // Changing the type, recipients or subject regenerates the text.
  const resetText = () => {
    setSubjectEdit(null);
    setBodyEdit(null);
  };
  const studentIdOf = (enrollmentId: string) => roster.find((e) => e.enrollment.id === enrollmentId)!.student.id;
  const nameOf = (studentId: string) => {
    const entry = roster.find((e) => e.student.id === studentId);
    return entry ? `${entry.student.lastName} ${entry.student.firstName}` : "?";
  };

  const onPreview = async () => {
    if (selectedEnrollments.length === 0) return setError(t.selectStudent);
    setError(null);
    setPreview(await resolveRecipients(db, selectedEnrollments.map(studentIdOf)));
  };

  if (preview) {
    const recipients = splitRecipients(preview.addresses);
    const link = buildMailto(recipients, subject, body);
    const none = preview.addresses.length === 0;
    return (
      <main className="space-y-4">
        <h2 className="text-2xl font-bold">{t.previewTitle}</h2>
        <dl className="space-y-2 text-lg">
          {recipients.to.length > 0 && (
            <div>
              <dt className="font-bold">{t.to}</dt>
              <dd data-testid="preview-to">{recipients.to.join(", ")}</dd>
            </div>
          )}
          {recipients.bcc.length > 0 && (
            <div>
              <dt className="font-bold">{t.bcc}</dt>
              <dd data-testid="preview-bcc">{recipients.bcc.join(", ")}</dd>
            </div>
          )}
          <div>
            <dt className="font-bold">{t.messageSubject}</dt>
            <dd>{subject}</dd>
          </div>
          <div>
            <dt className="font-bold">{t.messageBody}</dt>
            <dd className="whitespace-pre-wrap">{body}</dd>
          </div>
        </dl>
        {none && <p role="alert">{t.noRecipients}</p>}
        {preview.withoutAddress.length > 0 && (
          <p role="alert" data-testid="skipped">
            {t.withoutAddress}: {preview.withoutAddress.map(nameOf).join(", ")}
          </p>
        )}
        {link.length > MAILTO_LENGTH_WARNING && <p role="alert">{t.longMessageWarning}</p>}
        <p>{t.manualSendNote}</p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setPreview(null)}>
            {t.backToEdit}
          </Button>
          {!none && (
            <Button asChild>
              <a
                href={link}
                onClick={() =>
                  void recordMessagePreparation(db, {
                    preparedAt: new Date().toISOString(),
                    kind,
                    classId,
                    studentIds: selectedEnrollments.map(studentIdOf),
                    to: recipients.to,
                    bcc: recipients.bcc,
                    subject,
                    body,
                  }).then(context.reload)
                }
              >
                {t.openMailClient}
              </a>
            </Button>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="space-y-6">
      <Link className="inline-flex min-h-12 items-center text-lg underline" to={`/klasy/${classId}`}>
        {t.backToClass}
      </Link>
      <h2 className="text-2xl font-bold">
        {t.messageTitle} – {schoolClass.name}
      </h2>
      <SelectField
        id="message-kind"
        label={t.messageType}
        value={kind}
        onChange={(value) => {
          setKind(value as MessageKind);
          resetText();
        }}
      >
        {KINDS.map((item) => (
          <option key={item} value={item}>
            {MESSAGE_KIND_LABELS[item]}
          </option>
        ))}
      </SelectField>
      {kind === "supplies" && (
        <SelectField
          id="message-supply-subject"
          label={t.supplySubject}
          value={supplySubject}
          onChange={(value) => {
            setSupplySubject(value);
            resetText();
          }}
        >
          <option value="">{t.noSupplySubject}</option>
          {subjects.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </SelectField>
      )}

      <fieldset className="space-y-2">
        <legend className="text-lg font-semibold">{t.recipients}</legend>
        <label className="flex min-h-12 items-center gap-3 text-lg">
          <input
            type="radio"
            name="recipients"
            className="size-6"
            checked={wholeClass}
            onChange={() => {
              setWholeClass(true);
              resetText();
            }}
          />
          {t.wholeClass}
        </label>
        <label className="flex min-h-12 items-center gap-3 text-lg">
          <input
            type="radio"
            name="recipients"
            className="size-6"
            checked={!wholeClass}
            onChange={() => {
              setWholeClass(false);
              resetText();
            }}
          />
          {t.selectedStudents}
        </label>
        {!wholeClass &&
          roster.map((entry) => (
            <label key={entry.enrollment.id} className="ml-8 flex min-h-12 items-center gap-3 text-lg">
              <input
                type="checkbox"
                className="size-6"
                checked={chosen.includes(entry.enrollment.id)}
                onChange={(event) => {
                  setChosen(
                    event.target.checked
                      ? [...chosen, entry.enrollment.id]
                      : chosen.filter((id) => id !== entry.enrollment.id),
                  );
                  resetText();
                }}
              />
              {entry.student.lastName} {entry.student.firstName}
            </label>
          ))}
      </fieldset>

      <TextField id="message-subject" label={t.messageSubject} value={subject} onChange={setSubjectEdit} />
      <TextAreaField id="message-body" label={t.messageBody} value={body} onChange={setBodyEdit} />
      {error && <p role="alert">{error}</p>}
      <Button onClick={onPreview}>{t.preview}</Button>

      <section className="space-y-2" aria-labelledby="history-title">
        <h3 id="history-title" className="text-xl font-bold">
          {t.historyTitle}
        </h3>
        {context.data.history.length === 0 && <p>{t.noHistory}</p>}
        <ul className="text-lg" data-testid="message-history">
          {context.data.history.map((entry) => (
            <li key={entry.id}>
              {new Date(entry.preparedAt).toLocaleString("pl-PL")} – {entry.subject} ({t.prepared},{" "}
              {entry.to.length + entry.bcc.length} {t.recipientsCount})
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
