# Data model

Proposed logical model, not a frozen physical schema. Refine per stage. Use stable IDs (UUIDs proposed), explicit
foreign keys and transactions for multi-record changes. IndexedDB does not enforce foreign keys automatically;
repositories must enforce integrity.

| Entity             | Key attributes / relationships                                                              |
| ------------------ | ------------------------------------------------------------------------------------------- |
| SchoolSession      | id, name, archivedAt; owns school years                                                     |
| SchoolYear         | id, sessionId, label, start/end dates, archivedAt                                           |
| Class              | id, yearId, name, archivedAt                                                                |
| Student            | id, firstName, lastName, archivedAt; stable across years                                    |
| Enrollment         | id, studentId, classId, registerNumber, active/archive state                                |
| CatalogSubject     | id, name, normalized unique key, archivedAt                                                 |
| Subject            | id, catalogId, classId, recorded name, archivedAt                                           |
| TimetableSlot      | id, classId, subjectId, weekday, order, start/end time                                      |
| Lesson             | id, classId, subjectId, local date/time, topic, optional start instant and roster snapshot  |
| Attendance         | id, enrollmentId, lessonId, status; unique per student and lesson; no record = not marked   |
| Grade              | id, enrollmentId, subjectId, optional lessonId, date, value, modifier, reason, description  |
| BehaviorEntry      | id, enrollmentId, date, kind (remark/praise), text                                          |
| Homework           | id, classId, subjectId, description, dueDate                                                |
| HomeworkCompletion | homeworkId, enrollmentId, done                                                              |
| Assessment         | id, classId, subjectId, kind, date, studyTopics                                             |
| CalendarEvent      | id, sessionId, optional classId, date, name, description                                    |
| ParentContact      | id, permitted email address                                                                 |
| StudentContact     | studentId, contactId                                                                        |
| MessagePreparation | id, preparedAt, kind, classId, studentIds, to, bcc, subject, body; never a delivery receipt |
| FinalSubjectGrade  | enrollmentId, subjectId, value                                                              |
| FinalConduct       | enrollmentId, conduct grade                                                                 |
| PointEntry         | id, enrollmentId, date, signed amount, optional reason                                      |
| PromotionDecision  | enrollmentId, decision, optional destination enrollment                                     |
| Settings           | PIN configuration, active session/year, backup metadata, school hours as appropriate        |

## Integrity and lifecycle

Enrollments preserve class/year context; historical entries reference enrollment rather than current student class.
Subjects and lessons must belong to the relevant class. Prevent duplicate attendance for the same scope/student and
duplicate homework completion or final grade for the same key. Archive entities without cascading deletion. Reset
operations must have explicit transactional scope and preserve unrelated classes and archived history. New play sessions
isolate active school data. Full reset removes all local app data and settings.

Removing a catalogue subject hides it from new selections in all classes. Restoring it makes saved assignments available
again. Removing a class assignment leaves historical references intact. Older databases and backups build the catalogue
from existing subject names and retain the original class subject IDs.

On-demand lessons capture their start instant and the class enrollment IDs at that time. Earlier lessons retain their
original time range and optional timetable link. The roster snapshot and start instant are optional in older backups.

Removing a student archives the enrollment in that class. Restoration requires the original register number to be
available. Class deletion removes the class and its dependent records in one transaction. Student identities and contact
mappings remain when the student has an enrollment in another class or year. Class records already archived in an older
build remain in backups.

The optional settings accent colors are six-digit RGB hex values. When only the primary color is present, the lighter
accent defaults to a tint of that color.

Proposed date representation: local calendar dates as YYYY-MM-DD, wall-clock lesson times as HH:mm, timestamps as ISO
instants. Avoid UTC conversion of calendar-only dates. Index common class/date, enrollment/date and subject queries.
Assessment calendar entries should be derived rather than duplicated.

Backup envelope: format identifier, format version, export timestamp and complete data/settings payload. Validate shape,
references and supported version before import. Test migration from every supported schema. Decide reset dependency
rules, PIN storage/recovery and historical name handling before implementing affected features.
