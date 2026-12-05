# Exploratory Testing Session – Danielius

**Charter:** Explore the booking and equipment pages as an academic and as an admin, using unusual inputs, unusual action orders and keyboard-only navigation, to find usability, accessibility and validation problems not covered by the automated tests.

**Date:** 05/12/2026
**Time-box:** 30 minutes (start: 20:52, end: 21:14, 22 minutes used)
**Build tested:** main @ commit 4960d6b
**Browser:** Chrome (desktop, plus DevTools device mode at about 375px wide)
**Accounts used:** academic, admin, tech
**Data:** reset to seed data before the session (`POST /api/test/reset`)

## Session notes

| Time | Area | Action | Observation | Issue? |
|---|---|---|---|---|
| 20:52 | Keyboard | Tabbed through the login form | Focus order was Username, Password, Log in. Focus was always visible | No |
| 20:54 | Keyboard | Logged in with Enter, opened Bookings, booked EQ-003 and cancelled it using only the keyboard | All steps worked with Tab, Enter and Space, including the date-time inputs | No |
| 20:58 | Errors | Wrong password | "Invalid username or password" shown. Readable about 7 times before it disappeared | No |
| 20:59 | Errors | Booked EQ-002 tomorrow 10:00–11:00 (already booked) | "Equipment is already booked for this time". Clear, but it does not say when the equipment is free or who has it | F1 |
| 21:00 | Errors | Submitted a booking with no dates | The browser's own validation stopped the form at the Start field ("enter a valid value"), shown next to the field | No |
| 21:01 | Equipment ID | `eq-003` (lowercase) | Rejected: ID must be in capitals (format EQ-001) | F2 |
| 21:02 | Equipment ID | `EQ-3` | Rejected with a message showing the correct format (EQ-001) | No |
| 21:02 | Equipment ID | `EQ-003 ` (trailing space) | Accepted. The space is trimmed | No |
| 21:03 | Equipment ID | `EQ-999` | "Equipment EQ-999 not found" | No |
| 21:04 | Delete | Admin deleted EQ-005 | Deleted immediately. No confirmation and no undo | F3 |
| 21:05 | Delete | Admin deleted EQ-002 (active booking) | Blocked: "Cannot delete equipment with active bookings" | No |
| 21:06 | Maintenance | Tech scheduled maintenance for EQ-007 on a past date | Allowed. Task immediately listed as "Overdue (34 days)" | F4 |
| 21:08 | Odd input | Fault description `<b>bold text test</b>` | Displayed as plain text, not rendered as bold. Input is escaped | No |
| 21:08 | Odd input | Fault description with emoji | Emoji displayed correctly | No |
| 21:09 | Odd input | Very long unbroken fault description | Accepted, but the long text stretched the table and added scrollbars | F5 |
| 21:10 | Browser | Pressed F5 while logged in on another tab | Still logged in, but returned to the Equipment tab | F6 |
| 21:11 | Browser | Pressed the browser Back button | Left the app completely (went to the previous website) instead of the previous tab | F6 |
| 21:11 | Browser | Opened a second tab | Already logged in (shared session) | No |
| 21:12 | Browser | Logged out in tab 2, then used tab 1 | Tab 1 still showed the app until refreshed, then went to the login page | F7 |
| 21:13 | Small screen | DevTools device mode, about 375px wide | Nav tabs wrap and buttons are big enough to tap. Equipment table needs horizontal scrolling and the Actions column is cut off | F8 |
| 21:14 | Small screen | Same view | Equipment ID wraps onto two lines ("EQ-" / "001"). The Location search box has no placeholder, unlike "Name or ID" | F9 |

## Findings

| # | Type | Description | Severity | GitHub issue |
|---|---|---|---|---|
| F1 | Usability | The booking-conflict message does not say when the equipment is next free or who holds the booking, so the user has to guess another time | Low | |
| F2 | Usability | Equipment IDs must be typed exactly in capitals (lowercase is rejected) and from memory. No dropdown or lookup in the booking, fault and maintenance forms | Medium | #29 |
| F3 | Usability / data loss | Deleting equipment has no confirmation and no undo, so one misclick permanently removes a record | Medium–High | #28 |
| F8 | Usability (mobile) | On narrow screens the equipment table needs horizontal scrolling and the Actions column (status controls) is off-screen | Low–Medium | #30 |
| F3 | Usability / data loss | Deleting equipment has no confirmation and no undo, so one misclick permanently removes a record | Medium–High | |
| F4 | Question / validation | Maintenance can be scheduled in the past, and the task becomes overdue at once. The requirements do not say whether this is intended (e.g. recording missed maintenance) | Low–Medium | |
| F5 | Layout | Long unbroken text in a fault description does not wrap, so the table widens and gains scrollbars | Low | |
| F6 | Usability | Tabs are not part of browser history: Back leaves the app, and a refresh always returns to Equipment | Low–Medium | |
| F7 | Usability | After logging out in another tab, the open page does not notice the session ended until it is refreshed. The server still blocks actions, so this is not a security issue | Low | |
| F8 | Usability (mobile) | On narrow screens the equipment table needs horizontal scrolling and the Actions column (status controls) is off-screen | Low–Medium | |
| F9 | Usability (mobile) | Equipment ID wraps across two lines, and the Location search box has no placeholder text | Low | |

## Things that worked well

- Full keyboard-only use: logical focus order and a visible focus indicator throughout
- Error messages readable for long enough, and validation in two layers (the browser checks empty fields, the server checks business rules)
- Helpful format message for malformed IDs. Trailing spaces trimmed. Clear "not found" message
- Deleting equipment with an active booking is correctly blocked
- User input is escaped (HTML shown as text), and emoji are supported
- Sessions persist across refresh and tabs

## New test ideas

- Cypress: refreshing the page keeps the user logged in
- Cypress: HTML entered in a fault description is displayed as text, not rendered (regression check for escaping)
- Cypress: very long fault description wraps inside the table (after a fix)
- Cypress: delete shows a confirmation step (after a fix)
- Requirement clarification for F4, then a unit test either rejecting or allowing past maintenance dates

## Summary

**What worked well:** core journeys were usable by keyboard alone, errors were clear and readable, and important protections (active-booking delete block, input escaping, server-side permission checks) behaved correctly.

**What was risky or confusing:** irreversible delete with no confirmation (F3), typing exact equipment IDs from memory (F2), and the Back button leaving the app (F6).

**What the automated tests missed:** none of these findings caused an automated test to fail. They are usability, layout and design questions that need a human view of the interface. This supports using exploratory testing alongside the Cypress, axe and Supertest suites: those confirm the specified behaviour, while this session questioned whether the behaviour suits real users.