# UI design

## Agreed visual rules

White #FFFFFF background, green #91D58B buttons, black #000000 large readable labels. No student photos or decorative
colorful characters. Calendar exception: pink #C04485 text, numbers, buttons and events on white; light pink #FCE0EF
selection is proposed. Ensure readable contrast and visible focus; do not rely on color alone for statuses. Tablet-first
portrait and landscape, responsive phone and desktop, large touch targets, no hover-only actions. Polish only, light
theme only. No zoom required for ordinary use.

## Screen inventory

| Screen          | Content / actions                                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| Unlock          | Four-digit PIN; parent access where required                                                                         |
| Home            | Class selection, add class, separate calendar; “Lista obecności” subtitle; no student counts                         |
| Class           | Roster with register number, surname, first name and class; attendance, grades, remarks, daily activity, parent info |
| Student         | Grades across subjects, attendance/lateness, remarks/praise and counts; edit entries                                 |
| Lesson          | Manual lesson selection, times, topic and attendance                                                                 |
| Gradebook       | Class/subject grid or list, grade entry; daily grades grouped by large subject heading                               |
| Homework        | Assignment details, deadline and per-student completion                                                              |
| Assessments     | Test/quiz date and study topics                                                                                      |
| Calendar        | Month/year navigation, custom events and assessments                                                                 |
| Parent messages | Recipient selection, message composition, mail client handoff                                                        |
| Year completion | Final grades, conduct, points, promotion decisions, print actions                                                    |
| Settings        | PINs, backups, archives, resets, build identifier                                                                    |

Navigation is icon-first for a child who has just learnt to read: a bottom bar (Klasy, Kalendarz, Ustawienia), big tiles
with an icon and a short label for choosing a class and a class feature, a large "back" button on every inner screen,
and rarely used forms (new class, student or subject) behind a big "+" button. The next-year wizard is in the settings.
Icons are local line icons and always accompany a text label.

The app title is not repeated at the top of screens; only the home screen keeps its "Lista obecności" subtitle. Pinch
and double-tap zoom are disabled, so layouts must fit narrow phones (checked at 320 px) without horizontal scrolling.
Previous and next controls always share one row.

Exact screen layouts and class landing navigation are proposed until tested. Prefer attendance-first class access. Use
plain Polish labels, clear confirmations for destructive actions and simple back navigation. Keep free-text
remarks/praise without canned suggestions. Suggested minimum touch target 48 CSS px; validate actual readability on the
tablet.

Print layouts: certificates prefill agreed results but leave names blank; trip cards are blank forms. A4 PDF is a
proposed default. Trip-card fields may include date, destination, class, departure/return, supervisors, participants,
notes and signature; confirm before finalizing.
