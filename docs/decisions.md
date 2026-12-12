# Librus – Decisions

This file records significant decisions and their rationale. The [requirements](requirements.md) define product
behavior.

## D-001 — Class deletion follows class ownership

**Date** 2026.12.06

**Decision** Delete a confirmed class and its dependent records in a single transaction. Keep student identities with
enrollments in other classes or years. Retain records archived by earlier builds for backup compatibility.

**Reason** The owner chose permanent class deletion over the class archive. Class-owned and shared records need
different lifetimes to preserve the history of students enrolled elsewhere. See functional requirements 1.5 and 7.4.

## D-002 — A global catalogue keeps stable per-class subject identifiers

**Date** 2026.12.06

**Decision** Link class subject records to a global catalogue. Build the catalogue from normalized names when upgrading
existing databases and backups. Retain the identifiers already used by grades, lessons and other historical records.

**Reason** The owner chose a shared subject list with selections per class. Keeping the per-class identifiers allows
that transition without rewriting historical references and allows subjects to be removed from current selections while
retaining their history. See functional requirements 1.3 and 8.1.

## D-003 — Full reset and initialization use one local transaction

**Date** 2026.12.06

**Decision** Verify the current parent PIN, clear persisted app data and create the initial records in one IndexedDB
transaction. The installed app shell stays available.

**Reason** The owner requested the equivalent of a fresh installation. Using the normal initial records in the same
transaction lets a failed reset roll back and allows the reset to work offline. See functional requirements 8.3 and 8.4.

## D-004 — Background locking preserves the open page

**Date** 2026.12.06

**Decision** Revoke the user unlock when the document becomes hidden or receives a page-hide event. Hide the mounted
screen behind the PIN form so that the open page and draft stay in memory.

**Reason** The owner requested a fresh PIN prompt on every return from the background. Keeping the page mounted
preserves the current draft and its protection against an automatic reload during an update. See functional requirement
9.1.

## D-005 — The unlock screen includes an on-screen keypad

**Date** 2026.12.06

**Decision** Provide numeric buttons in the unlock screen and support physical keyboard entry in the same form.

**Reason** The owner offered an on-screen keypad or opening the system numeric keyboard. In-app buttons are available
when the unlock screen appears, independent of automatic keyboard opening. See functional requirement 9.1.

## D-006 — On-demand lessons retain the existing lesson records

**Date** 2026.12.12

**Decision** Start lessons from their class subject and record the start instant and roster on the existing lesson
record. Attendance continues to reference the lesson and enrollment IDs. Existing lessons keep their times and marks.

**Reason** The owner requested repeated starts independent of the calendar. Recording each start separately keeps
attendance isolated. Keeping the roster at start makes the lesson history independent of later class roster changes. See
functional requirements 2.1–2.4.
