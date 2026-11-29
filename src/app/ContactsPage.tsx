import { useState, type SyntheticEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { DeleteButton, TextField } from "@/components/ui/fields";
import {
  addContact,
  deleteContact,
  listContacts,
  listStudentContacts,
  setStudentContact,
} from "@/infrastructure/database/organizationRepository";
import { listClasses, listRoster } from "@/infrastructure/database/schoolRepository";
import { organizationStrings as t } from "@/shared/organizationStrings";
import { strings } from "@/shared/strings";
import { useApp } from "./context";
import { ParentGate } from "./ParentGate";
import { useUnsavedForm } from "./pwa/useUnsavedForm";
import { describeError, useLoad } from "./useLoad";

function Contacts() {
  const { db, settings } = useApp();
  const data = useLoad(async () => {
    const classes = await listClasses(db, settings.activeYearId);
    const rosters = await Promise.all(classes.map((item) => listRoster(db, item.id)));
    const [contacts, links] = await Promise.all([listContacts(db), listStudentContacts(db)]);
    return { classes, rosters, contacts, links };
  }, [db, settings.activeYearId]);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  useUnsavedForm(email !== "");

  if (!data.data) return <p>{strings.loading}</p>;
  const { classes, rosters, contacts, links } = data.data;

  const onSubmit = async (event: SyntheticEvent) => {
    event.preventDefault();
    try {
      await addContact(db, email);
      setEmail("");
      setError(null);
      data.reload();
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  return (
    <main className="space-y-6">
      <Link className="inline-flex min-h-12 items-center text-lg underline" to="/ustawienia">
        {strings.settingsTitle}
      </Link>
      <h2 className="text-2xl font-bold">{t.contactsTitle}</h2>
      <p>{t.contactsIntro}</p>

      {contacts.length === 0 && <p>{t.noContacts}</p>}
      <ul className="space-y-2" data-testid="contact-list">
        {contacts.map((contact) => (
          <li key={contact.id} className="flex flex-wrap items-center gap-3 text-lg">
            <span>{contact.email}</span>
            <DeleteButton
              label={t.delete}
              confirmLabel={t.confirmDelete}
              cancelLabel={strings.cancel}
              onConfirm={async () => {
                await deleteContact(db, contact.id);
                data.reload();
              }}
            />
          </li>
        ))}
      </ul>
      <form className="space-y-3" onSubmit={onSubmit} noValidate>
        <TextField id="contact-email" label={t.email} type="email" value={email} onChange={setEmail} />
        {error && <p role="alert">{error}</p>}
        <Button type="submit">{t.addContact}</Button>
      </form>

      {contacts.length > 0 && (
        <section className="space-y-4" aria-labelledby="mapping-title">
          <h3 id="mapping-title" className="text-xl font-bold">
            {t.studentAddresses}
          </h3>
          {classes.map((schoolClass, index) => (
            <div key={schoolClass.id}>
              <h4 className="text-lg font-bold">{schoolClass.name}</h4>
              <ul className="space-y-2">
                {rosters[index].map((entry) => (
                  <li key={entry.enrollment.id}>
                    <fieldset>
                      <legend className="text-lg">
                        {entry.student.lastName} {entry.student.firstName}
                      </legend>
                      {contacts.map((contact) => (
                        <label key={contact.id} className="flex min-h-12 items-center gap-3 text-lg">
                          <input
                            type="checkbox"
                            className="size-6"
                            checked={links.some((l) => l.studentId === entry.student.id && l.contactId === contact.id)}
                            onChange={async (event) => {
                              await setStudentContact(db, entry.student.id, contact.id, event.target.checked);
                              data.reload();
                            }}
                          />
                          {contact.email}
                        </label>
                      ))}
                    </fieldset>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}

export function ContactsPage() {
  return (
    <ParentGate>
      <Contacts />
    </ParentGate>
  );
}
