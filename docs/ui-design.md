# UI design

## Agreed visual rules

White background with two user-selected accent colors. Use the darker choice for primary actions and selection,
including the calendar, and the lighter choice for secondary controls. Destructive confirmations use red and explicit
labels. No student photos or decorative colorful characters. Ensure readable contrast and visible focus. Tablet-first
portrait and landscape, responsive phone and desktop, large touch targets, no hover-only actions. Polish only, light
theme only. No zoom required for ordinary use.

Appearance settings show two color swatches and a save button. The settings screen omits hexadecimal values.

## Screen inventory

| Screen          | Content / actions                                                                                          |
| --------------- | ---------------------------------------------------------------------------------------------------------- |
| Unlock          | Centered four-digit PIN form with a numeric keypad and physical keyboard input                             |
| Home            | Class selection and creation                                                                               |
| Class           | Compact feature tiles, numbered roster with links to student details, subjects, and a class removal action |
| Subjects        | Global subject catalogue with add, remove and restore actions                                              |
| Class subjects  | Checklist of catalogue subjects assigned to the class                                                      |
| Class roster    | Numbered list with add, edit and remove actions, plus restoration from the student archive                 |
| Student         | Grades across subjects, attendance/lateness, remarks/praise and counts; edit entries                       |
| Subject lessons | Start an on-demand lesson or open a past lesson from its history                                           |
| Lesson          | Date and time in the title, a compact attendance list, and lesson topic                                    |
| Gradebook       | Class/subject grid or list, grade entry; daily grades grouped by large subject heading                     |
| Homework        | Assignment details, deadline and per-student completion                                                    |
| Assessments     | Test/quiz date and study topics                                                                            |
| Calendar        | Month/year navigation, custom events and assessments                                                       |
| Parent messages | Recipient selection, message composition, mail client handoff                                              |
| Year completion | Final grades, conduct, points, promotion decisions, print actions                                          |
| Settings        | Appearance, PINs, backups, full reset, build identifier                                                    |

Navigation uses a bottom bar (Klasy, Przedmioty, Kalendarz, Ustawienia), icon tiles for choosing a class or feature, and
back links on inner screens. Add forms open from "+" buttons. The next-year wizard is in the settings. Local line icons
accompany visible labels or have an accessible name when the action is icon-only. Removals require confirmation.

See [School and students](requirements.md#1-school-and-students) for class naming modes and roster form behavior.
Subject screens and the roster use the same list and button styling. The class subject checklist saves selections as
they change.

The lesson attendance control uses an empty square, a green check, a red cross and a yellow S. Each state also has an
accessible text label.

Pinch and double-tap zoom are disabled, so layouts must fit narrow phones (checked at 320 px) without horizontal
scrolling. Previous and next controls always share one row.

Class navigation and layouts await physical-device usability checks. Use plain Polish labels, clear confirmations for
destructive actions and simple back navigation. Keep free-text remarks/praise without canned suggestions. Suggested
minimum touch target 48 CSS px; validate actual readability on the tablet.

Print layouts: certificates prefill agreed results but leave names blank; trip cards are blank forms. A4 PDF is a
proposed default. Trip-card fields may include date, destination, class, departure/return, supervisors, participants,
notes and signature; confirm before finalizing.
