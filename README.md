# StudyMate

A working student planner: timetable, tasks, study hours and exams in one place.
Plain HTML, CSS and JavaScript. No framework, no build step, no backend, no external
dependencies. Runs on GitHub Pages as static files, and also by opening `index.html`
straight from disk.

Everything a student enters is stored in this browser's `localStorage` under one key
(`studymate.v1`), so it survives a reload and a browser restart. Nothing leaves the device.

## Files

    index.html     the five screens, the tab bar and the two dialogs
    styles.css     design tokens and components (indigo / ink / slate, one card style)
    app.js         state, storage, derived numbers, screens, forms and routing
    .nojekyll      tells GitHub Pages to serve the files as they are
    README.md

## What it does

**First run** asks for a name and greets the student by it from then on. The gear on
Home opens settings, where the name can be changed or all data reset.

**Home** shows today's date, the classes running today (with a "Now" badge for the class
in progress), the week's study goal against hours actually logged, and the next exam with
a day count.

**Timetable** is one week, Monday to Sunday. Pick a day, then add a class (subject, day,
start, end, room). Tapping a class opens it for editing or deleting. Gaps of 25 minutes or
more between classes are shown as break rows, and the card at the bottom says what the next
teaching day looks like.

**Tasks** are grouped as due today, this week, overdue, later and done, with filter chips.
Add a task (title, optional subject, due date), tick it off, tap it to edit or delete. An
amber note appears when something is overdue.

**Study planner** sets a weekly hour goal per subject and logs sessions (subject, minutes,
date, with quick-pick durations). The bars and totals are the real logged minutes for the
current week. Recent sessions can be deleted from the list.

**Progress** is computed from that data: hours this week with a per-day chart, a week-on-week
comparison, tasks done out of the total in a ring, the study streak, the last four weeks, and
the next exam.

A brand-new student sees a calm prompt to add a first class or task instead of empty cards
and rows of zeros.

## Data model

```js
{
  v: 1,
  name: "Hamsika",
  subjects: [{ id, name, goal }],          // goal = hours per week
  classes:  [{ id, subjectId, day, start, end, room }],   // day 0 = Monday, times "HH:MM"
  tasks:    [{ id, title, subjectId, due, done, doneAt }],// dates "YYYY-MM-DD"
  sessions: [{ id, subjectId, minutes, date }],
  exams:    [{ id, name, subjectId, date }]
}
```

Records point at subjects by id, so renaming a subject updates every screen that shows it.
Subjects are created from the subject picker in the forms and from "Add subject" in the
planner.

## Publishing on GitHub Pages

1. Create a repository and upload the contents of this folder to the root of the default branch.
2. Settings -> Pages -> Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The site appears at `https://<user>.github.io/<repo>/` after a minute or two.

All paths are relative, so it also works from a subfolder.

## Notes and deliberate simplifications

- **Tasks have a due date, not a due time.** The brief asked for title, subject and due date.
- **"This week" means the next seven days.** A strict calendar week would push everything
  into a "later" bucket on a Saturday or Sunday evening. Anything beyond seven days is
  grouped under "Later" so nothing disappears.
- **The planner logs what was studied; it does not schedule study blocks.** The mockup showed
  a "tonight's plan" timetable, but the brief asked for weekly goals plus logged sessions, so
  the planner shows the goal, the logged hours and the session history.
- **No clash detection** when two classes overlap on the same day.
- **The streak** counts consecutive days with at least one logged session, starting from today
  (or yesterday, so a streak is not lost before the day is over).
- **No dark mode**, and data does not sync between browsers or devices.
- Times are entered and shown in the device's own 12/24-hour setting for time inputs; the app
  prints times as 12-hour with AM/PM.
