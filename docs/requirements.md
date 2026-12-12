# Librus – Requirements

## Overview

Librus is an unofficial, Polish-language pretend-school register that supports a child's pretend school, not a real
school administration system. The following requirements are agreed unless marked open. All dates use real device time;
there is no simulated clock.

## Functional Requirements

### 1. School and students

- [ ] **1.1**: The user can create multiple classes with arbitrary names (e.g. 1A, 4B).
    - The class creation form supports typing a name or selecting both a number from 1 to 9 and a letter from A to I.
- [ ] **1.2**: The user can add and edit students with register number, surname and first name. The roster displays
      these details in class context.
    - The add form proposes the lowest available register number in the class. The user can change it.
    - Student photographs are not supported.
- [ ] **1.3**: Users manage one global subject catalogue and choose which subjects are assigned to each class. Each
      class has its own school hours and timetable, with different lessons per weekday.
- [ ] **1.4**: Student details aggregate grades across subjects, attendance, lateness, remarks and praise, including
      counts.
- [ ] **1.5**: The user can permanently delete a class and its associated records after confirmation.
    - Student identities and records associated with other classes or years are preserved.

### 2. Lessons and attendance

- [ ] **2.1**: The user selects a class subject and starts a lesson on demand. Every start creates a separate lesson,
      even for the same subject on the same day. The title shows the date and time recorded at start.
    - Starting a lesson requires no calendar date, timetable slot or manually entered times.
- [ ] **2.2**: The user can browse a subject's past lessons and record lesson topics. Past daily diary entries remain
      available in the daily view.
- [ ] **2.3**: The attendance list starts with all students unmarked. A single control per student cycles through
      present, absent, late and unmarked. Marks belong to the individual lesson.
    - Previously recorded excused absences remain visible.
- [ ] **2.4**: The user can correct or delete incorrect attendance entries.

### 3. Grades and behavior

- [ ] **3.1**: The user can record grades 1–6 with plus/minus, subject, reason/type (e.g. quiz), free description and an
      option to notify parents.
- [ ] **3.2**: The application provides a class gradebook by subject, individual student grades across subjects, and
      daily grades grouped by subject with student names and grades.
    - The user can browse earlier days.
- [ ] **3.3**: The user can record free-text remarks and praise, without templates or suggestions.
- [ ] **3.4**: The user can edit and delete individual grades, remarks and praise.

### 4. Homework and assessments

- [ ] **4.1**: Homework has a description, deadline, parent notification option and per-student done/not done tracking.
- [ ] **4.2**: The user can announce tests and quizzes with dates and study topics.
    - Announced assessments appear in the calendar.
    - The user can notify parents about them.

### 5. Calendar

- [ ] **5.1**: The application shows a monthly calendar with real dates and month/year navigation.
- [ ] **5.2**: The user can create custom events with date, name and description.
    - Examples: trips, sports days, St Nicholas Day, parent meetings, holidays and ceremonies.
- [ ] **5.3**: The calendar shows scheduled assessments.
    - Calendar visual rules are defined in [UI design](ui-design.md).

### 6. Parent communication

- [ ] **6.1**: The user can prepare messages for one student, selected students or an entire class.
    - Supported content: grades, homework, tests, subject-specific supply lists, trips and general information.
    - The text is prefilled from existing data where possible and is always editable before the message is opened.
    - A message to several students never contains individual student data, such as grades.
- [ ] **6.2**: Messages are handed to the configured external email client via `mailto`, with prefilled recipients,
      subject and body.
    - The user sends the message manually.
    - The application does not claim delivery; any history records preparation only.
- [ ] **6.3**: Parent-controlled permitted addresses and student-to-recipient mappings are provided as planned
      safeguards.
    - `mailto` cannot enforce them after the email client opens.
- [ ] **6.4**: The user sees a preview of recipients, subject and body before the email client is opened.
    - A single recipient is placed in To; several recipients are placed in Bcc so that parents do not see each other.
    - Students without an assigned address are listed in a warning and skipped.
    - Contacts are managed in the settings behind the parent PIN.

### 7. End of school year

- [ ] **7.1**: The user can enter final subject grades and conduct grades: wzorowe, bardzo dobre, dobre, poprawne,
      nieodpowiednie, naganne.
    - Final subject grades are whole numbers from 1 to 6, without + or −.
- [ ] **7.2**: The user can manually add and subtract end-of-year points for work, mistakes or handwriting, and the
      application shows the total.
    - Decisions and most counting are left to the child.
    - Points are dated whole-number entries (positive or negative) with an optional reason; the total is their sum and
      has no automatic effect on grades.
- [ ] **7.3**: The application applies no automatic promotion rules; the child decides on promotion or repeating a
      class.
    - A decision is only recorded; students move to the next year when the user starts it.
- [ ] **7.4**: Historical records, stable student identity and archived school years are preserved.
    - Subjects and timetables can be copied to a new school year when appropriate.
    - A school year can start and end at any real date.
    - Starting the next year archives the current one and asks, for each student, whether they are promoted (to a class
      name typed by the user), repeat the class, or are left out.
- [ ] **7.5**: The application generates printable school certificates with grades, conduct and points, leaving first
      and last name blank for handwriting.
    - Layout: A4 portrait with school name, title, blank name lines, school year, class, a table of final grades,
      conduct, points, and blank date and signature lines.
- [ ] **7.6**: The application generates blank printable trip cards for handwritten completion.
    - Fields: date, destination, class, departure and return times, supervisors, participants, notes and signature.

### 8. Archive and reset

- [ ] **8.1**: The user can archive and restore students and subjects without losing historical records.
    - Archiving a student removes the enrollment from the active class roster.
    - Removing a subject globally hides it from new selections in all classes. Restoring it restores saved assignments.
      A subject can also be unassigned from one class independently.
- [ ] **8.2**: The user can permanently delete individual grades, remarks and praise.
    - No audit trail is required.
- [ ] **8.3**: The application provides five reset levels:
    - reset student entries,
    - reset class entries while retaining students, subjects and timetable,
    - start a new school year and archive the previous year,
    - start a new play session and archive the previous school,
    - full app reset, which permanently deletes all local school data and settings, including both PINs, and returns the
      app to its initial state.
- [ ] **8.4**: The first four reset levels require simple confirmation. Full reset requires a configured parent PIN and
      re-entry of that PIN at confirmation.
    - Open: the exact scope of dependent records for student and class resets must be defined before implementation.

### 9. Access and backups

- [ ] **9.1**: The user can set and change a local four-digit user PIN.
    - With a user PIN set, the app requests it at launch and when the user returns after the app goes to the background.
      After unlocking a backgrounded page, the user returns to the same screen with unsaved form input intact.
    - The code can be entered using an on-screen numeric keypad or a physical keyboard.
    - The user PIN is optional on first launch. A forgotten PIN cannot be recovered.
- [ ] **9.2**: A separate parent PIN protects administrative settings, permitted email addresses, backup import and full
      reset.
- [ ] **9.3**: The user can manually export and import complete versioned JSON backups.
    - The application shows the last backup date.
    - The application reminds the user periodically to back up (seven days proposed).
- [ ] **9.4**: The application starts with no classes or students on first launch.
    - A sample data generator is available for development only.

## Non-Functional Requirements

### 1. Platform and usability

- [ ] **1.1**: The application is tablet-first, works in portrait and landscape, and is responsive on phones and desktop
      browsers.
    - The class overview provides a roster and a separate entry point for managing students and subjects.
- [ ] **1.2**: The user interface is Polish-only with a light theme and two independently configurable accent colors.
- [ ] **1.3**: The application uses an original app icon.

### 2. Offline and updates

- [ ] **2.1**: All functionality works offline, except the initial download, updates and external email delivery.
- [ ] **2.2**: Updates are applied automatically without confirmation and without interrupting active work.

### 3. Data and privacy

- [ ] **3.1**: Data is preserved across application versions from Stage 1, and old backups are migrated.
    - Downgrade support is not required.
- [ ] **3.2**: The application contains no tracking, advertising or CDN runtime assets.
- [ ] **3.3**: The public repository contains only fictional test data.

## Technical Constraints and Requirements

### 1. Platform

- [ ] **1.1**: The application is an installable local-first PWA.
- [ ] **1.2**: The application has no backend, accounts or synchronization, and no real Librus integration.

### 2. Security

- [ ] **2.1**: PINs are local UI gates, not cryptographic security.
- [ ] **2.2**: The database and backups are not encrypted.

## Out of scope

Averages, attendance percentages, half-year grades and diplomas are not committed requirements and must not be added by
default.
