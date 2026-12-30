/* StudyMate - a working student app.
   Plain HTML, CSS and JavaScript. No framework, no build step, no network calls.
   All data lives in localStorage under one key. */

(function () {
  'use strict';

  /* =========================================================
     Constants and state
     ========================================================= */

  var KEY = 'studymate.v1';

  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var SCREENS = ['home', 'timetable', 'tasks', 'planner', 'progress'];

  var state = load();
  var selectedDay = null;      // day shown on the Timetable screen (0 = Monday)
  var taskFilter = 'all';      // chip filter on the Tasks screen

  function blank() {
    return { v: 1, name: '', subjects: [], classes: [], tasks: [], sessions: [], exams: [] };
  }

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return blank();
      return normalize(JSON.parse(raw));
    } catch (e) {
      return blank();
    }
  }

  function normalize(d) {
    var s = blank();
    if (!d || typeof d !== 'object') return s;
    s.name = typeof d.name === 'string' ? d.name : '';
    ['subjects', 'classes', 'tasks', 'sessions', 'exams'].forEach(function (k) {
      if (Array.isArray(d[k])) s[k] = d[k];
    });
    s.subjects = s.subjects.filter(function (x) { return x && x.id && x.name; });
    s.classes = s.classes.filter(function (x) { return x && x.id && x.start && x.end; });
    s.tasks = s.tasks.filter(function (x) { return x && x.id && x.title && x.due; });
    s.sessions = s.sessions.filter(function (x) { return x && x.id && x.date && +x.minutes > 0; });
    s.exams = s.exams.filter(function (x) { return x && x.id && x.date; });
    return s;
  }

  function save() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      announce('This browser would not save. Your changes may be lost on reload.');
    }
  }

  function uid(prefix) {
    return prefix + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  /* =========================================================
     Dates and times
     ========================================================= */

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function isoOf(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseISO(s) {
    var p = String(s || '').split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function todayD() {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function addDays(d, n) {
    var x = new Date(d.getTime());
    x.setDate(x.getDate() + n);
    return x;
  }

  function startOfWeek(d) {
    var x = new Date(d.getTime());
    var w = (x.getDay() + 6) % 7;          // Monday = 0
    x.setDate(x.getDate() - w);
    x.setHours(0, 0, 0, 0);
    return x;
  }

  function dayIdx(d) { return (d.getDay() + 6) % 7; }

  function diffDays(a, b) {
    return Math.round((a.getTime() - b.getTime()) / 86400000);
  }

  function toMin(hhmm) {
    var p = String(hhmm || '').split(':');
    return (+p[0] || 0) * 60 + (+p[1] || 0);
  }

  function nowMin() {
    var n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  }

  function fmtTime(hhmm) {
    var m = toMin(hhmm);
    var h = Math.floor(m / 60), mm = m % 60;
    var ap = h >= 12 ? 'PM' : 'AM';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + pad2(mm) + ' ' + ap;
  }

  function fmtTimeShort(hhmm) {
    var m = toMin(hhmm);
    var h = Math.floor(m / 60), mm = m % 60;
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + pad2(mm);
  }

  function fmtRange(start, end) {
    var a = toMin(start), b = toMin(end);
    var same = (a < 720) === (b < 720);
    return same ? fmtTimeShort(start) + ' \u2013 ' + fmtTime(end)
                : fmtTime(start) + ' \u2013 ' + fmtTime(end);
  }

  /* =========================================================
     Formatting helpers
     ========================================================= */

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtHours(minutes) {
    var h = minutes / 60;
    var r = Math.round(h * 10) / 10;
    return (r % 1 === 0 ? String(r) : r.toFixed(1)) + 'h';
  }

  function hoursNumber(minutes) {
    return String(Math.round((minutes / 60) * 100) / 100);
  }

  function fmtDur(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    if (h && m) return h + 'h ' + m + 'm';
    if (h) return h + 'h';
    return m + 'm';
  }

  function fmtDateShort(isoStr) {
    var d = parseISO(isoStr);
    return DAYS_SHORT[dayIdx(d)] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
  }

  function fmtDateLong(d) {
    return DAYS[dayIdx(d)] + ' \u00b7 ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
  }

  function fmtTopDate(d) {
    return DAYS_SHORT[dayIdx(d)].toUpperCase() + ' \u00b7 ' + d.getDate() + ' ' + MONTHS[d.getMonth()].toUpperCase();
  }

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function pctWidth(part, whole) {
    if (!whole) return 0;
    return Math.max(0, Math.min(100, Math.round((part / whole) * 100)));
  }

  /* =========================================================
     Subjects
     ========================================================= */

  function subjById(id) {
    for (var i = 0; i < state.subjects.length; i++) {
      if (state.subjects[i].id === id) return state.subjects[i];
    }
    return null;
  }

  function subjName(id) {
    var s = subjById(id);
    return s ? s.name : '';
  }

  function ensureSubject(name) {
    var n = String(name || '').trim().replace(/\s+/g, ' ');
    if (!n) return null;
    for (var i = 0; i < state.subjects.length; i++) {
      if (state.subjects[i].name.toLowerCase() === n.toLowerCase()) return state.subjects[i].id;
    }
    var s = { id: uid('s_'), name: n, goal: 0 };
    state.subjects.push(s);
    return s.id;
  }

  function subjectUsage(id) {
    var n = 0;
    n += state.classes.filter(function (c) { return c.subjectId === id; }).length;
    n += state.tasks.filter(function (t) { return t.subjectId === id; }).length;
    n += state.sessions.filter(function (s) { return s.subjectId === id; }).length;
    n += state.exams.filter(function (e) { return e.subjectId === id; }).length;
    return n;
  }

  /* =========================================================
     Selectors over the real data
     ========================================================= */

  function classesFor(day) {
    return state.classes
      .filter(function (c) { return +c.day === +day; })
      .sort(function (a, b) { return toMin(a.start) - toMin(b.start); });
  }

  function weekDays() {
    var start = startOfWeek(todayD());
    var out = [];
    for (var i = 0; i < 7; i++) {
      var d = addDays(start, i);
      out.push({ date: d, iso: isoOf(d), minutes: 0 });
    }
    state.sessions.forEach(function (s) {
      out.forEach(function (day) { if (day.iso === s.date) day.minutes += +s.minutes; });
    });
    return out;
  }

  function weekMinutes() {
    return weekDays().reduce(function (sum, d) { return sum + d.minutes; }, 0);
  }

  function weekSessions() {
    var start = startOfWeek(todayD());
    var a = isoOf(start), b = isoOf(addDays(start, 6));
    return state.sessions.filter(function (s) { return s.date >= a && s.date <= b; });
  }

  function subjectWeekMinutes(id) {
    return weekSessions()
      .filter(function (s) { return s.subjectId === id; })
      .reduce(function (sum, s) { return sum + (+s.minutes); }, 0);
  }

  function totalGoal() {
    return state.subjects.reduce(function (sum, s) { return sum + (+s.goal || 0); }, 0);
  }

  function activeClassId() {
    var n = nowMin();
    var list = classesFor(dayIdx(todayD()));
    for (var i = 0; i < list.length; i++) {
      if (n >= toMin(list[i].start) && n < toMin(list[i].end)) return list[i].id;
    }
    return null;
  }

  function nextExam() {
    var t = isoOf(todayD());
    var list = state.exams
      .filter(function (e) { return e.date >= t; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return list[0] || null;
  }

  /* What the Home card shows: the next exam still to come, or, when every exam
     has already passed, the most recent one. A past exam stays reachable. */
  function examForHome() {
    var t = isoOf(todayD());
    var next = nextExam();
    if (next) return { exam: next, past: false };
    var past = state.exams
      .filter(function (e) { return e.date < t; })
      .sort(function (a, b) { return a.date > b.date ? -1 : a.date < b.date ? 1 : 0; });
    return past.length ? { exam: past[0], past: true } : null;
  }

  /* Every exam: the upcoming ones soonest first, then the past ones newest first. */
  function examsAll() {
    var t = isoOf(todayD());
    var byDate = function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; };
    var upcoming = state.exams.filter(function (e) { return e.date >= t; }).sort(byDate);
    var past = state.exams.filter(function (e) { return e.date < t; }).sort(function (a, b) { return byDate(b, a); });
    return upcoming.concat(past);
  }

  function streak() {
    var have = {};
    state.sessions.forEach(function (s) { have[s.date] = true; });
    var d = todayD();
    var n = 0;
    if (!have[isoOf(d)]) d = addDays(d, -1);
    while (have[isoOf(d)]) { n++; d = addDays(d, -1); }
    return n;
  }

  function lastFourWeeks() {
    var out = [];
    var base = startOfWeek(todayD());
    for (var i = 3; i >= 0; i--) {
      var ws = addDays(base, -7 * i);
      var we = addDays(ws, 6);
      var a = isoOf(ws), b = isoOf(we);
      var mins = state.sessions
        .filter(function (s) { return s.date >= a && s.date <= b; })
        .reduce(function (sum, s) { return sum + (+s.minutes); }, 0);
      out.push({ label: 'W' + (4 - i), minutes: mins, now: i === 0 });
    }
    return out;
  }

  function taskGroups() {
    var t = isoOf(todayD());
    var g = { dueToday: [], thisWeek: [], overdue: [], later: [], done: [] };
    state.tasks.forEach(function (task) {
      if (task.done) { g.done.push(task); return; }
      if (task.due < t) g.overdue.push(task);
      else if (task.due === t) g.dueToday.push(task);
      else if (task.due <= isoOf(addDays(todayD(), 7))) g.thisWeek.push(task);
      else g.later.push(task);
    });
    ['dueToday', 'thisWeek', 'overdue', 'later'].forEach(function (k) {
      g[k].sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
    });
    g.done.sort(function (a, b) {
      var x = a.doneAt || '', y = b.doneAt || '';
      return x < y ? 1 : x > y ? -1 : 0;
    });
    return g;
  }

  function openTaskCount() {
    var g = taskGroups();
    return g.dueToday.length + g.thisWeek.length + g.overdue.length + g.later.length;
  }


  /* =========================================================
     Icons
     ========================================================= */

  var ICON = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 19.5h4L19 9a2.1 2.1 0 0 0-3-3L5.5 16.5v3z"/><path d="m14.5 7.5 3 3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M3.5 10.5h17M8 3.5v4M16 3.5v4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.1"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a1.9 1.9 0 1 1-2.7 2.7l-.1-.1a1.6 1.6 0 0 0-2.7 1.1v.2a1.9 1.9 0 1 1-3.8 0v-.1a1.6 1.6 0 0 0-2.7-1.2l-.1.1a1.9 1.9 0 1 1-2.7-2.7l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3.8a1.9 1.9 0 1 1 0-3.8h.1a1.6 1.6 0 0 0 1.2-2.7l-.1-.1a1.9 1.9 0 1 1 2.7-2.7l.1.1a1.6 1.6 0 0 0 2.7-1.1V3.8a1.9 1.9 0 1 1 3.8 0v.1a1.6 1.6 0 0 0 2.7 1.2l.1-.1a1.9 1.9 0 1 1 2.7 2.7l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.2a1.9 1.9 0 1 1 0 3.8h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9.5 7V5.2h5V7M6.6 7l.8 12.1a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5L17.4 7"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5 4.5 9.8 12 13l7.5-3.2z"/><path d="M7.5 11.6v3.6c0 1.7 2 2.8 4.5 2.8s4.5-1.1 4.5-2.8v-3.6"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8.5v4.5M12 16.4v.1"/><circle cx="12" cy="12" r="8.6"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.5 13.7 9l4.5 1.7-4.5 1.7L12 17l-1.7-4.6L5.8 10.7 10.3 9z"/></svg>'
  };

  /* =========================================================
     Small builders
     ========================================================= */

  function topline(leftHtml, rightHtml) {
    return '<div class="topline"><span class="eyebrow eyebrow--muted">' + leftHtml + '</span>' +
      '<span class="topline__right">' + rightHtml + '</span></div>';
  }

  function fab(action, label, day) {
    return '<button type="button" class="fab" data-action="' + action + '"' +
      (day != null ? ' data-day="' + day + '"' : '') + ' aria-label="' + label + '">' + ICON.plus + '</button>';
  }

  function emptyState(icon, title, text, actions) {
    return '<div class="empty">' +
      (icon ? '<span class="empty__icon">' + icon + '</span>' : '') +
      '<p class="empty__title">' + esc(title) + '</p>' +
      '<p class="empty__text">' + esc(text) + '</p>' +
      (actions ? '<div class="empty__actions">' + actions + '</div>' : '') +
      '</div>';
  }

  function weekLabel() {
    var ws = startOfWeek(todayD());
    var we = addDays(ws, 6);
    return 'Week ' + ws.getDate() + '\u2013' + we.getDate() + ' ' + MONTHS[we.getMonth()];
  }

  function examCountdown(days) {
    if (days < 0) return { tone: 'badge--plain', text: days === -1 ? 'Yesterday' : (-days) + ' days ago' };
    return {
      tone: days <= 3 ? 'badge--red' : 'badge--amber',
      text: days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days + ' days'
    };
  }

  function examCard(ex) {
    var when = examCountdown(diffDays(parseISO(ex.date), todayD()));
    var name = subjName(ex.subjectId);
    return '<button type="button" class="card exam" data-action="edit-exam" data-id="' + ex.id + '">' +
      '<span class="exam__icon">' + ICON.calendar + '</span>' +
      '<span class="item__body">' +
      '<span class="item__title">' + esc(name ? name + ' \u00b7 ' + ex.name : ex.name) + '</span>' +
      '<span class="item__meta">' + fmtDateShort(ex.date) + '</span>' +
      '</span>' +
      '<span class="badge ' + when.tone + '">' + when.text + '</span>' +
      '</button>';
  }

  /* One exam as a list row, for the full list on Progress. The countdown sits in
     the meta line so a long exam name still gets the width of the row. */
  function examRow(ex) {
    var when = examCountdown(diffDays(parseISO(ex.date), todayD()));
    var name = subjName(ex.subjectId);
    return '<button type="button" class="item item--exam" data-action="edit-exam" data-id="' + ex.id + '">' +
      '<span class="item__body">' +
      '<span class="item__title">' + esc(name ? name + ' \u00b7 ' + ex.name : ex.name) + '</span>' +
      '<span class="item__meta">' + fmtDateShort(ex.date) + ' \u00b7 ' + when.text + '</span>' +
      '</span>' +
      '<span class="item__chev">' + ICON.pencil + '</span>' +
      '</button>';
  }

  /* =========================================================
     Screen: welcome (first run)
     ========================================================= */

  function renderOnboarding() {
    return '<div class="onboard">' +
      '<span class="onboard__mark">' + ICON.book + '</span>' +
      '<p class="eyebrow">StudyMate</p>' +
      '<h1 class="title" id="title-onboard" tabindex="-1">What\u2019s your name?</h1>' +
      '<p class="lede">Your classes, tasks, study hours and exams in one place. Start with your name so the app can greet you.</p>' +
      '<form class="onboard__form" data-form="name" data-mode="onboard" novalidate>' +
      '<label class="field"><span>Your name</span>' +
      '<input name="name" type="text" autocomplete="given-name" placeholder="e.g. Hamsika" required>' +
      '</label>' +
      '<button type="submit" class="btn btn--block">Get started</button>' +
      '</form>' +
      '<p class="onboard__note">Everything you add stays in this browser on this device.</p>' +
      '</div>';
  }

  /* =========================================================
     Screen: home
     ========================================================= */

  function renderHome() {
    var t = todayD();
    var tIso = isoOf(t);
    var hr = new Date().getHours();
    var greeting = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    var todays = classesFor(dayIdx(t));
    var dueToday = state.tasks.filter(function (x) { return !x.done && x.due === tIso; });
    var overdue = state.tasks.filter(function (x) { return !x.done && x.due < tIso; });
    var out = [];

    out.push('<div class="topline"><span class="eyebrow">StudyMate</span>' +
      '<span class="topline__right"><span class="topline__date">' + fmtTopDate(t) + '</span>' +
      '<button type="button" class="iconbtn" data-action="settings" aria-label="Settings">' + ICON.gear + '</button>' +
      '</span></div>');
    out.push('<h1 class="title" id="title-home" tabindex="-1">' + greeting + ',<br>' + esc(state.name) + '</h1>');

    var nothing = !state.classes.length && !state.tasks.length && !state.sessions.length && !state.exams.length;

    if (nothing) {
      out.push('<div class="card card--pad mt-20">' +
        '<p class="h2">Let\u2019s set up your week</p>' +
        '<p class="meta mt-6">Add the classes you attend and the work you owe. StudyMate builds your day, your planner and your progress from there.</p>' +
        '<div class="empty__actions empty__actions--start">' +
        '<button type="button" class="btn btn--sm" data-action="add-class">Add a class</button>' +
        '<button type="button" class="btn btn--sm btn--soft" data-action="add-task">Add a task</button>' +
        '</div></div>');
      return out.join('');
    }

    out.push('<div class="stats">' +
      '<div class="stat"><span class="stat__value">' + todays.length + '</span><span class="stat__label">' +
      (todays.length === 1 ? 'class today' : 'classes today') + '</span></div>' +
      '<a class="stat stat--link" href="#/tasks">' +
      (overdue.length
        ? '<span class="stat__value stat__value--late">' + overdue.length + '</span>' +
          '<span class="stat__label">' + (overdue.length === 1 ? 'task overdue' : 'tasks overdue') + '</span>' +
          '<span class="stat__sub">' + (dueToday.length ? dueToday.length + ' due today' : 'nothing due today') + '</span>'
        : '<span class="stat__value">' + dueToday.length + '</span>' +
          '<span class="stat__label">' + (dueToday.length === 1 ? 'task due today' : 'tasks due today') + '</span>') +
      '</a>' +
      '</div>');

    out.push('<div class="home-grid"><div class="home-col">');

    out.push('<div class="row-head"><h2 class="h2">Today\u2019s classes</h2><span class="meta">' +
      (todays.length ? plural(todays.length, 'class', 'classes') : '') + '</span></div>');

    if (todays.length) {
      var activeId = activeClassId();
      out.push('<div class="card list">' + todays.map(function (c) {
        var meta = c.room ? 'Room ' + esc(c.room) : fmtDur(toMin(c.end) - toMin(c.start));
        return '<div class="item">' +
          '<span class="item__time">' + fmtTimeShort(c.start) + '</span>' +
          '<span class="item__body"><span class="item__title">' + esc(subjName(c.subjectId)) + '</span>' +
          '<span class="item__meta">' + meta + '</span></span>' +
          (c.id === activeId ? '<span class="badge badge--indigo">Now</span>' : '') +
          '</div>';
      }).join('') + '</div>');
    } else {
      out.push(emptyState(ICON.calendar, 'Nothing on ' + DAYS[dayIdx(t)],
        'Your timetable has no classes for today.',
        '<button type="button" class="btn btn--sm btn--soft" data-action="add-class">Add a class</button>'));
    }

    out.push('</div><div class="home-col">');

    var mins = weekMinutes();
    var goalH = totalGoal();
    var goalMin = goalH * 60;
    out.push('<div class="row-head"><h2 class="h2">Study goal</h2><span class="meta">' +
      (goalMin ? (mins ? fmtDur(mins) : '0h') + ' of ' + fmtHours(goalMin) : 'No goal set') + '</span></div>');

    if (goalMin) {
      var pct = pctWidth(mins, goalMin);
      var pace = ((dayIdx(t) + 1) / 7) * 100;
      var badge = pct >= 100 ? '<span class="badge badge--green">Goal met</span>'
        : pct >= pace ? '<span class="badge badge--green">On track</span>'
        : '<span class="badge badge--amber">Behind</span>';
      out.push('<div class="card card--pad">' +
        '<div class="goal__head"><span class="eyebrow eyebrow--muted">This week</span>' + badge + '</div>' +
        '<p class="goal__value">' + (mins ? fmtDur(mins) : '0h') + ' <span>of ' + fmtHours(goalMin) + '</span></p>' +
        '<div class="bar"><span style="width:' + pct + '%"></span></div>' +
        '<p class="meta mt-10">' + plural(weekSessions().length, 'session', 'sessions') + ' logged this week</p>' +
        '</div>');
    } else {
      out.push('<div class="card card--pad">' +
        '<p class="h2">No weekly goal yet</p>' +
        '<p class="meta mt-6">Set how many hours you want to study each week and this fills in as you log sessions.</p>' +
        '<button type="button" class="btn btn--sm btn--soft mt-12" data-action="go-planner">Set a goal</button>' +
        '</div>');
    }

    var homeExam = examForHome();
    if (homeExam) {
      out.push('<div class="row-head"><h2 class="h2">' + (homeExam.past ? 'Past exam' : 'Next exam') + '</h2></div>');
      out.push(examCard(homeExam.exam));
    } else {
      out.push('<div class="card card--pad mt-20">' +
        '<p class="h2">Exam countdown</p>' +
        '<p class="meta mt-6">Add your exam dates and the next one shows up here.</p>' +
        '<button type="button" class="btn btn--sm btn--soft mt-12" data-action="add-exam">Add an exam</button>' +
        '</div>');
    }

    out.push('</div></div>');

    return out.join('');
  }

  /* =========================================================
     Screen: timetable
     ========================================================= */

  function classRow(c) {
    var meta = c.room ? 'Room ' + esc(c.room) : fmtDur(toMin(c.end) - toMin(c.start));
    return '<button type="button" class="item" data-action="edit-class" data-id="' + c.id + '">' +
      '<span class="item__time item__time--wide">' + fmtRange(c.start, c.end) + '</span>' +
      '<span class="item__body"><span class="item__title">' + esc(subjName(c.subjectId)) + '</span>' +
      '<span class="item__meta">' + meta + '</span></span>' +
      '<span class="item__chev">' + ICON.pencil + '</span>' +
      '</button>';
  }

  function rowsWithGaps(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      if (i > 0) {
        var prev = list[i - 1];
        var gap = toMin(list[i].start) - toMin(prev.end);
        if (gap >= 25) {
          var label = (toMin(prev.end) < 15 * 60 && toMin(list[i].start) > 12 * 60) ? 'Lunch' : 'Break';
          out.push('<div class="item item--muted">' +
            '<span class="item__time item__time--wide">' + fmtRange(prev.end, list[i].start) + '</span>' +
            '<span class="item__body"><span class="item__title">' + label + '</span></span></div>');
        }
      }
      out.push(classRow(list[i]));
    }
    return out.join('');
  }

  function upNext() {
    for (var k = 1; k <= 7; k++) {
      var d = addDays(todayD(), k);
      var list = classesFor(dayIdx(d));
      if (list.length) return { d: d, list: list, k: k };
    }
    return null;
  }

  function renderTimetable() {
    var t = todayD();
    var ws = startOfWeek(t);
    var day = selectedDay == null ? dayIdx(t) : selectedDay;
    var out = [];

    out.push(topline(weekLabel(), fab('add-class', 'Add a class', day)));
    out.push('<h1 class="title" id="title-timetable" tabindex="-1">Timetable</h1>');

    var strip = [];
    for (var i = 0; i < 7; i++) {
      var d = addDays(ws, i);
      var count = classesFor(i).length;
      strip.push('<button type="button" class="day' + (i === dayIdx(t) ? ' day--today' : '') + '"' +
        ' data-action="pick-day" data-day="' + i + '" aria-pressed="' + (i === day ? 'true' : 'false') + '"' +
        ' aria-label="' + DAYS[i] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + plural(count, 'class', 'classes') + '">' +
        '<span class="day__dow">' + DAYS_SHORT[i] + '</span>' +
        '<span class="day__num">' + d.getDate() + '</span>' +
        (count ? '<span class="day__dot"></span>' : '') +
        '</button>');
    }
    out.push('<div class="daystrip" role="group" aria-label="Day of the week">' + strip.join('') + '</div>');

    var list = classesFor(day);
    var shown = addDays(ws, day);
    out.push('<div class="row-head"><h2 class="h2">' + DAYS[day] + ' \u00b7 ' + shown.getDate() + ' ' + MONTHS[shown.getMonth()] +
      '</h2><span class="meta">' + (list.length ? plural(list.length, 'class', 'classes') : '') + '</span></div>');

    if (list.length) {
      out.push('<div class="card list">' + rowsWithGaps(list) + '</div>');
    } else {
      out.push(emptyState(ICON.calendar, 'No classes on ' + DAYS[day],
        'Add one and it shows up here and on Home.',
        '<button type="button" class="btn btn--sm btn--soft" data-action="add-class" data-day="' + day + '">Add a class</button>'));
    }

    var nx = upNext();
    if (nx) {
      var first = nx.list[0], last = nx.list[nx.list.length - 1];
      var half = nx.list.length >= 2 && toMin(last.end) <= 13 * 60;
      out.push('<div class="card card--pad mt-20"><div class="goal__head">' +
        '<div><p class="h2">' + (nx.k === 1 ? 'Tomorrow' : DAYS[dayIdx(nx.d)]) + ' \u00b7 ' + plural(nx.list.length, 'class', 'classes') + '</p>' +
        '<p class="meta mt-4">' + fmtTime(first.start) + ' \u2013 ' + fmtTime(last.end) + '</p></div>' +
        (half ? '<span class="badge badge--plain">Half day</span>' : '') +
        '</div></div>');
    }

    return out.join('');
  }

  /* =========================================================
     Screen: tasks
     ========================================================= */

  function taskRow(task) {
    var tIso = isoOf(todayD());
    var meta = [];
    var subj = subjName(task.subjectId);
    if (subj) meta.push(esc(subj));
    if (task.done) meta.push('Done ' + fmtDateShort(task.doneAt || task.due));
    else if (task.due === tIso) meta.push('Due today');
    else meta.push('Due ' + fmtDateShort(task.due));

    var late = 0;
    if (!task.done && task.due < tIso) late = diffDays(todayD(), parseISO(task.due));

    return '<div class="item item--task' + (task.done ? ' is-done' : '') + '">' +
      '<button type="button" class="check" role="checkbox" aria-checked="' + (task.done ? 'true' : 'false') + '"' +
      ' data-action="toggle-task" data-id="' + task.id + '"' +
      ' aria-label="Mark \u201c' + esc(task.title) + '\u201d as ' + (task.done ? 'not done' : 'done') + '">' + ICON.check + '</button>' +
      '<button type="button" class="taskbtn" data-action="edit-task" data-id="' + task.id + '">' +
      '<span class="item__title">' + esc(task.title) + '</span>' +
      '<span class="item__meta">' + meta.join(' \u00b7 ') + '</span></button>' +
      (late ? '<span class="badge badge--red">' + plural(late, 'day', 'days') + ' late</span>' : '') +
      '</div>';
  }

  function renderTasks() {
    var g = taskGroups();
    var open = openTaskCount();
    var out = [];

    out.push(topline(open + ' open \u00b7 ' + g.done.length + ' done', fab('add-task', 'Add a task')));
    out.push('<h1 class="title" id="title-tasks" tabindex="-1">Tasks</h1>');

    var chips = [
      { key: 'all', label: 'All' },
      { key: 'today', label: 'Today ' + g.dueToday.length },
      { key: 'overdue', label: 'Overdue ' + g.overdue.length },
      { key: 'done', label: 'Done ' + g.done.length }
    ];
    out.push('<div class="chips" role="group" aria-label="Filter tasks">' + chips.map(function (c) {
      return '<button type="button" class="chip" data-action="filter" data-filter="' + c.key + '" aria-pressed="' +
        (taskFilter === c.key ? 'true' : 'false') + '">' + c.label + '</button>';
    }).join('') + '</div>');

    var sections = [
      { key: 'today', title: 'Due today', items: g.dueToday },
      { key: 'week', title: 'This week', items: g.thisWeek },
      { key: 'overdue', title: 'Overdue', items: g.overdue },
      { key: 'later', title: 'Later', items: g.later },
      { key: 'done', title: 'Done', items: g.done }
    ];
    var wanted = { all: ['today', 'week', 'overdue', 'later', 'done'], today: ['today'], overdue: ['overdue'], done: ['done'] }[taskFilter];

    var shown = sections.filter(function (s) { return wanted.indexOf(s.key) >= 0 && s.items.length; });
    var emptyCopy = {
      all: ['No tasks yet', 'Add your first assignment and it shows up here, grouped by when it is due.'],
      today: ['Nothing due today', 'Enjoy the gap, or add something small to get ahead.'],
      overdue: ['Nothing overdue', 'Every task is still on time.'],
      done: ['Nothing done yet', 'Tick a task off and it lands here.']
    }[taskFilter];

    if (!shown.length) {
      var actions = taskFilter === 'all'
        ? '<button type="button" class="btn btn--sm btn--soft" data-action="add-task">Add a task</button>'
        : '';
      out.push('<div class="mt-20">' + emptyState(ICON.check, emptyCopy[0], emptyCopy[1], actions) + '</div>');
    } else {
      shown.forEach(function (s) {
        out.push('<div class="group"><h2 class="group__title">' + s.title + '</h2>' +
          '<div class="card list">' + s.items.map(taskRow).join('') + '</div></div>');
      });
    }

    if (g.overdue.length && taskFilter !== 'done') {
      out.push('<div class="nudge mt-18">' + ICON.alert + '<span>' +
        (g.overdue.length === 1 ? '1 task is overdue.' : g.overdue.length + ' tasks are overdue.') +
        ' Clear ' + (g.overdue.length === 1 ? 'it' : 'them') + ' to get back on top of this week.</span></div>');
    }

    return out.join('');
  }

  /* =========================================================
     Screen: study planner
     ========================================================= */

  function renderPlanner() {
    var t = todayD();
    var mins = weekMinutes();
    var goalH = totalGoal();
    var goalMin = goalH * 60;
    var sess = weekSessions();
    var out = [];

    out.push(topline(weekLabel(), fab('add-session', 'Log a study session')));
    out.push('<h1 class="title" id="title-planner" tabindex="-1">Study planner</h1>');

    var pct = goalMin ? pctWidth(mins, goalMin) : 0;
    var badge = '';
    if (goalMin) {
      var pace = ((dayIdx(t) + 1) / 7) * 100;
      badge = pct >= 100 ? '<span class="badge badge--green">Goal met</span>'
        : pct >= pace ? '<span class="badge badge--green">On track</span>'
        : '<span class="badge badge--amber">Behind</span>';
    }
    out.push('<div class="row-head"><h2 class="h2">This week</h2><span class="meta">' +
      (goalMin ? fmtHours(goalMin) + ' weekly goal' : 'No goal set') + '</span></div>');
    out.push('<div class="card card--pad">' +
      '<div class="goal__head"><span class="eyebrow eyebrow--muted">Logged</span>' + badge + '</div>' +
      '<p class="goal__value">' + (mins ? fmtDur(mins) : '0h') +
      ' <span>' + (goalMin ? 'of ' + fmtHours(goalMin) : 'no goal yet') + '</span></p>' +
      (goalMin ? '<div class="bar"><span style="width:' + pct + '%"></span></div>' : '') +
      '<p class="meta mt-10">' + plural(sess.length, 'session', 'sessions') + ' \u00b7 ' +
      plural(sess.reduce(function (a, s) { return a + (+s.minutes); }, 0) ? new Set(sess.map(function (s) { return s.subjectId; })).size : 0, 'subject', 'subjects') +
      '</p>' +
      '<button type="button" class="btn btn--sm btn--soft mt-12" data-action="add-session">Log a session</button>' +
      '</div>');

    out.push('<div class="row-head"><h2 class="h2">Subject goals</h2>' +
      '<button type="button" class="goalrow__btn" data-action="add-subject">Add subject</button></div>');

    if (!state.subjects.length) {
      out.push(emptyState(ICON.spark, 'No subjects yet',
        'Add a class or a task and its subject appears here, ready for a weekly hour goal.',
        '<button type="button" class="btn btn--sm btn--soft" data-action="add-subject">Add a subject</button>'));
    } else {
      var ordered = state.subjects.slice().sort(function (a, b) {
        var ag = +a.goal > 0 ? 0 : 1, bg = +b.goal > 0 ? 0 : 1;
        if (ag !== bg) return ag - bg;
        return a.name.localeCompare(b.name);
      });
      out.push('<div class="card list">' + ordered.map(function (s) {
        var done = subjectWeekMinutes(s.id);
        var goal = (+s.goal || 0) * 60;
        var p = goal ? pctWidth(done, goal) : 0;
        return '<button type="button" class="goalrow goalrow--btn" data-action="edit-subject" data-id="' + s.id + '">' +
          '<span class="goalrow__head"><span class="goalrow__name">' + esc(s.name) + '</span>' +
          '<span class="goalrow__nums">' + (goal
            ? (done ? fmtDur(done) : '0h') + ' / ' + fmtHours(goal)
            : '<em>Set goal</em>') + '</span></span>' +
          (goal ? '<span class="bar"><span style="width:' + p + '%"></span></span>' : '') +
          '</button>';
      }).join('') + '</div>');
    }

    var recent = state.sessions.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.id > a.id) ? 1 : -1;
    }).slice(0, 8);

    out.push('<div class="row-head"><h2 class="h2">Recent sessions</h2>' +
      (recent.length ? '<span class="meta">' + plural(state.sessions.length, 'logged', 'logged') + '</span>' : '') + '</div>');

    if (!recent.length) {
      out.push(emptyState(ICON.book, 'No sessions logged yet',
        'Log what you actually study and the bars above fill in for real.',
        '<button type="button" class="btn btn--sm btn--soft" data-action="add-session">Log a session</button>'));
    } else {
      out.push('<div class="card list">' + recent.map(function (s) {
        return '<div class="item session">' +
          '<span class="item__body"><span class="item__title">' + esc(subjName(s.subjectId) || 'Study') + '</span>' +
          '<span class="item__meta">' + fmtDateShort(s.date) + '</span></span>' +
          '<span class="session__dur">' + fmtDur(+s.minutes) + '</span>' +
          '<button type="button" class="iconbtn iconbtn--danger" data-action="delete-session" data-id="' + s.id + '"' +
          ' aria-label="Delete the ' + esc(fmtDur(+s.minutes)) + ' session on ' + fmtDateShort(s.date) + '">' + ICON.trash + '</button>' +
          '</div>';
      }).join('') + '</div>');
    }

    if (!sess.length && state.sessions.length) {
      out.push('<div class="nudge nudge--indigo mt-18">' + ICON.spark +
        '<span>Nothing logged this week yet. Log one session and your progress page starts moving.</span></div>');
    }

    return out.join('');
  }

  /* =========================================================
     Screen: progress
     ========================================================= */

  function donut(pct) {
    var r = 26, c = 2 * Math.PI * r;
    var dash = (pct / 100) * c;
    return '<svg class="donut" width="62" height="62" viewBox="0 0 62 62" role="img" aria-label="' + pct + '% of tasks done">' +
      '<circle class="donut__track" cx="31" cy="31" r="' + r + '" fill="none" stroke-width="7"/>' +
      '<circle class="donut__fill" cx="31" cy="31" r="' + r + '" fill="none" stroke-width="7" stroke-linecap="' + (pct > 0 ? 'round' : 'butt') + '"' +
      ' stroke-dasharray="' + dash.toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 31 31)"/>' +
      '<text class="donut__label" x="31" y="35" text-anchor="middle">' + pct + '%</text>' +
      '</svg>';
  }

  function renderProgress() {
    var t = todayD();
    var days = weekDays();
    var mins = weekMinutes();
    var wsPrev = addDays(startOfWeek(t), -7);
    var a = isoOf(wsPrev), b = isoOf(addDays(wsPrev, 6));
    var lastMins = state.sessions
      .filter(function (s) { return s.date >= a && s.date <= b; })
      .reduce(function (sum, s) { return sum + (+s.minutes); }, 0);

    var g = taskGroups();
    var done = g.done.length, total = state.tasks.length;
    var donePct = total ? Math.round((done / total) * 100) : 0;
    var st = streak();
    var activeDays = days.filter(function (d) { return d.minutes > 0; }).length;
    var out = [];

    out.push(topline(weekLabel(), '<span class="topline__date">' + daysLeftLabel() + '</span>'));
    out.push('<h1 class="title" id="title-progress" tabindex="-1">Progress</h1>');

    if (!state.sessions.length && !state.tasks.length && !state.exams.length) {
      out.push('<div class="mt-20">' + emptyState(ICON.spark, 'Nothing to measure yet',
        'Log a study session or tick off a task and your hours, streak and chart appear here.',
        '<button type="button" class="btn btn--sm btn--soft" data-action="add-session">Log a session</button>' +
        '<button type="button" class="btn btn--sm btn--ghost" data-action="add-task">Add a task</button>') + '</div>');
      return out.join('');
    }

    var delta = (mins - lastMins) / 60;
    var dBadge = '';
    if (lastMins || mins) {
      if (delta > 0.01) dBadge = '<span class="badge badge--green">+' + fmtDur(mins - lastMins) + ' vs last week</span>';
      else if (delta < -0.01) dBadge = '<span class="badge badge--amber">\u2212' + fmtDur(lastMins - mins) + ' vs last week</span>';
      else dBadge = '<span class="badge badge--plain">Same as last week</span>';
    }

    var max = days.reduce(function (m, d) { return Math.max(m, d.minutes); }, 0);

    out.push('<div class="card card--pad mt-16">' +
      '<div class="goal__head"><span class="big">' + hoursNumber(mins) + '<span>hrs</span></span>' + dBadge + '</div>' +
      '<p class="meta mt-6">studied this week \u00b7 ' + plural(activeDays, 'day', 'days') + '</p>' +
      '<div class="chart" aria-hidden="true">' + days.map(function (d, i) {
        var h = d.minutes && max ? Math.max(2, Math.round((d.minutes / max) * 100)) : 0;
        var isToday = i === dayIdx(t);
        var lab = ['M', 'T', 'W', 'TH', 'F', 'S', 'SU'][i];
        return '<div class="chart__col">' +
          '<div class="chart__bar' + (isToday ? ' chart__bar--now' : '') + (d.minutes ? '' : ' chart__bar--zero') + '"' +
          ' style="height:' + h + '%"></div>' +
          '<span class="chart__label' + (isToday ? ' chart__label--now' : '') + '">' + lab + '</span></div>';
      }).join('') + '</div>' +
      '<p class="sr-only">' + days.map(function (d) { return DAYS[dayIdx(d.date)] + ' ' + (d.minutes ? fmtDur(d.minutes) : 'nothing'); }).join(', ') + '</p>' +
      '</div>');

    out.push('<div class="duo">' +
      '<div class="card panel">' + donut(donePct) +
      '<span class="panel__value">' + done + ' of ' + total + '</span>' +
      '<span class="panel__label">tasks done</span></div>' +
      '<div class="card panel">' +
      '<span class="panel__value">' + plural(st, 'day', 'days') + '</span>' +
      '<span class="panel__label">study streak</span>' +
      '<div class="dots" aria-hidden="true">' + days.map(function (d) {
        return '<i class="' + (d.minutes ? 'on' : '') + '"></i>';
      }).join('') + '</div>' +
      '<span class="panel__label mt-8">' + activeDays + ' of 7 days this week</span>' +
      '</div></div>');

    var weeks = lastFourWeeks();
    var wmax = weeks.reduce(function (m, w) { return Math.max(m, w.minutes); }, 0);
    out.push('<div class="card card--pad mt-12">' +
      '<div class="goal__head"><p class="h2">Last 4 weeks</p><span class="meta">hrs studied</span></div>' +
      '<div class="weeks">' + weeks.map(function (w) {
        var h = wmax ? Math.max(4, Math.round((w.minutes / wmax) * 100)) : 4;
        return '<div class="weekcol' + (w.now ? ' weekcol--now' : '') + '">' +
          '<span class="weekcol__val">' + hoursNumber(w.minutes) + '</span>' +
          '<div class="weekcol__bar" style="height:' + h + '%"></div>' +
          '<span class="weekcol__lab">' + w.label + '</span></div>';
      }).join('') + '</div></div>');

    var exams = examsAll();
    if (exams.length) {
      out.push('<div class="row-head"><h2 class="h2">Exams</h2>' +
        '<button type="button" class="btn btn--sm btn--soft" data-action="add-exam">Add</button></div>');
      out.push('<div class="card list">' + exams.map(examRow).join('') + '</div>');
    } else {
      out.push('<div class="card card--pad mt-12"><div class="goal__head">' +
        '<div><p class="h2">No exams added</p><p class="meta mt-4">Add an exam to see a countdown here.</p></div>' +
        '<button type="button" class="btn btn--sm btn--soft" data-action="add-exam">Add</button>' +
        '</div></div>');
    }

    return out.join('');
  }

  function daysLeftLabel() {
    var t = todayD();
    var left = 6 - dayIdx(t);
    if (left === 0) return 'Last day';
    return plural(left, 'day left', 'days left');
  }

  /* =========================================================
     Modal plumbing
     ========================================================= */

  var view = document.getElementById('main');
  var tabbar = document.getElementById('tabbar');
  var modal = document.getElementById('modal');
  var confirmDlg = document.getElementById('confirm');
  var statusEl = document.getElementById('status');
  var subjectList = document.getElementById('subject-list');

  function announce(msg) {
    statusEl.textContent = '';
    window.setTimeout(function () { statusEl.textContent = msg; }, 40);
  }

  function openModal(inner) {
    if (modal.open) modal.close();
    modal.innerHTML = '<div class="modal__inner">' + inner + '</div>';
    modal.showModal();
    var first = modal.querySelector('input:not([type="hidden"]), select');
    if (first) first.focus();
  }

  function closeModal() { if (modal.open) modal.close(); }

  function fail(form, msg) {
    var p = form.querySelector('.form__error');
    if (p) { p.textContent = msg; p.hidden = false; }
    var first = form.querySelector('input, select');
    if (first) first.focus();
  }

  function findById(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function confirmAction(title, text, label, fn) {
    if (confirmDlg.open) confirmDlg.close();
    confirmDlg.innerHTML = '<div class="modal__inner">' +
      '<h2 class="form__title" id="confirm-title">' + esc(title) + '</h2>' +
      '<p class="confirm__text">' + esc(text) + '</p>' +
      '<div class="form__actions">' +
      '<button type="button" class="btn btn--ghost" data-cancel>Cancel</button>' +
      '<button type="button" class="btn btn--danger" data-ok>' + esc(label) + '</button>' +
      '</div></div>';
    confirmDlg.showModal();
    var ok = confirmDlg.querySelector('[data-ok]');
    ok.focus();
    ok.addEventListener('click', function () { confirmDlg.close(); fn(); });
    confirmDlg.querySelector('[data-cancel]').addEventListener('click', function () { confirmDlg.close(); });
  }

  function actionsRow(submitLabel) {
    return '<div class="form__actions">' +
      '<button type="button" class="btn btn--ghost" data-action="close">Cancel</button>' +
      '<button type="submit" class="btn">' + submitLabel + '</button>' +
      '</div>';
  }

  /* =========================================================
     Subject picker
     ========================================================= */

  function subjectField(currentId, optional) {
    var opts = state.subjects.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === currentId ? ' selected' : '') + '>' + esc(s.name) + '</option>';
    }).join('');

    var startNew = !currentId && !state.subjects.length;
    var placeholder = (!currentId && !optional && state.subjects.length > 1)
      ? '<option value="" selected disabled>Choose a subject</option>'
      : '';

    return '<label class="field"><span>Subject' + (optional ? ' <em>(optional)</em>' : '') + '</span>' +
      '<select name="subjectPick">' +
      (optional ? '<option value=""' + (currentId ? '' : ' selected') + '>None</option>' : placeholder) +
      opts +
      '<option value="__new"' + (startNew ? ' selected' : '') + '>+ New subject</option>' +
      '</select></label>' +
      '<label class="field" data-new-subject' + (startNew ? '' : ' hidden') + '><span>New subject</span>' +
      '<input name="subjectNew" type="text" autocomplete="off" placeholder="e.g. DBMS"></label>';
  }

  function readSubject(form) {
    var pick = form.querySelector('[name="subjectPick"]');
    if (!pick) return { pick: '', name: '', id: null };
    if (pick.value === '__new') {
      var input = form.querySelector('[name="subjectNew"]');
      return { pick: '__new', name: cleanName(input ? input.value : ''), id: null };
    }
    var s = pick.value ? subjById(pick.value) : null;
    return { pick: pick.value, name: s ? s.name : '', id: s ? s.id : null };
  }

  function syncNewSubject(select) {
    var form = select.form || (select.closest ? select.closest('form') : null);
    if (!form) return;
    var field = form.querySelector('[data-new-subject]');
    if (!field) return;
    var isNew = select.value === '__new';
    field.hidden = !isNew;
    if (isNew) {
      var input = field.querySelector('input');
      if (input && !input.value) input.focus();
    }
  }

  /* =========================================================
     Forms
     ========================================================= */

  function openClassForm(id, day) {
    var c = id ? findById(state.classes, id) : null;
    var d = c ? +c.day : (day != null ? +day : (selectedDay == null ? dayIdx(todayD()) : selectedDay));
    openModal(
      '<form data-form="class" data-id="' + (c ? c.id : '') + '" novalidate>' +
      '<h2 class="form__title" id="modal-title">' + (c ? 'Edit class' : 'Add a class') + '</h2>' +
      subjectField(c ? c.subjectId : null, false) +
      '<label class="field"><span>Day</span><select name="day">' + DAYS.map(function (n, i) {
        return '<option value="' + i + '"' + (i === d ? ' selected' : '') + '>' + n + '</option>';
      }).join('') + '</select></label>' +
      '<div class="field-row">' +
      '<label class="field"><span>Starts</span><input name="start" type="time" required value="' + (c ? c.start : '09:00') + '"></label>' +
      '<label class="field"><span>Ends</span><input name="end" type="time" required value="' + (c ? c.end : '09:50') + '"></label>' +
      '</div>' +
      '<label class="field"><span>Room <em>(optional)</em></span>' +
      '<input name="room" type="text" autocomplete="off" placeholder="e.g. B-204" value="' + esc(c ? c.room : '') + '"></label>' +
      '<p class="form__error" role="alert" hidden></p>' +
      actionsRow(c ? 'Save changes' : 'Add class') +
      (c ? '<button type="button" class="btn btn--danger-ghost" data-action="delete-class" data-id="' + c.id + '">Delete class</button>' : '') +
      '</form>');
  }

  function openTaskForm(id) {
    var t = id ? findById(state.tasks, id) : null;
    openModal(
      '<form data-form="task" data-id="' + (t ? t.id : '') + '" novalidate>' +
      '<h2 class="form__title" id="modal-title">' + (t ? 'Edit task' : 'Add a task') + '</h2>' +
      '<label class="field"><span>What is it?</span>' +
      '<input name="title" type="text" autocomplete="off" required placeholder="e.g. Assignment 3" value="' + esc(t ? t.title : '') + '"></label>' +
      subjectField(t ? t.subjectId : null, true) +
      '<label class="field"><span>Due date</span>' +
      '<input name="due" type="date" required value="' + (t ? t.due : isoOf(todayD())) + '"></label>' +
      '<p class="form__error" role="alert" hidden></p>' +
      actionsRow(t ? 'Save changes' : 'Add task') +
      (t ? '<button type="button" class="btn btn--danger-ghost" data-action="delete-task" data-id="' + t.id + '">Delete task</button>' : '') +
      '</form>');
  }

  function openSessionForm(id) {
    var s = id ? findById(state.sessions, id) : null;
    openModal(
      '<form data-form="session" data-id="' + (s ? s.id : '') + '" novalidate>' +
      '<h2 class="form__title" id="modal-title">' + (s ? 'Edit session' : 'Log a study session') + '</h2>' +
      subjectField(s ? s.subjectId : null, false) +
      '<div class="field-row">' +
      '<label class="field"><span>Minutes</span>' +
      '<input name="minutes" type="number" inputmode="numeric" min="5" max="600" step="5" required value="' + (s ? +s.minutes : 60) + '"></label>' +
      '<label class="field"><span>Date</span>' +
      '<input name="date" type="date" required value="' + (s ? s.date : isoOf(todayD())) + '"></label>' +
      '</div>' +
      '<div class="quickrow" role="group" aria-label="Quick durations">' +
      [30, 45, 60, 90, 120].map(function (m) {
        return '<button type="button" class="chip chip--sm" data-action="set-minutes" data-min="' + m + '">' + fmtDur(m) + '</button>';
      }).join('') + '</div>' +
      '<p class="form__error" role="alert" hidden></p>' +
      actionsRow(s ? 'Save changes' : 'Log session') +
      (s ? '<button type="button" class="btn btn--danger-ghost" data-action="delete-session" data-id="' + s.id + '">Delete session</button>' : '') +
      '</form>');
  }

  function openSubjectForm(id) {
    var s = id ? subjById(id) : null;
    var used = s ? subjectUsage(s.id) : 0;
    openModal(
      '<form data-form="subject" data-id="' + (s ? s.id : '') + '" novalidate>' +
      '<h2 class="form__title" id="modal-title">' + (s ? 'Subject goal' : 'Add a subject') + '</h2>' +
      '<label class="field"><span>Subject</span>' +
      '<input name="name" type="text" autocomplete="off" required placeholder="e.g. DBMS" value="' + esc(s ? s.name : '') + '"></label>' +
      '<label class="field"><span>Weekly goal in hours <em>(optional)</em></span>' +
      '<input name="goal" type="number" inputmode="decimal" min="0" max="60" step="0.5" placeholder="e.g. 6" value="' + (s && +s.goal ? +s.goal : '') + '"></label>' +
      '<p class="form__hint">How many hours a week you want to put into this subject. Logged sessions count towards it automatically.</p>' +
      '<p class="form__error" role="alert" hidden></p>' +
      actionsRow(s ? 'Save' : 'Add subject') +
      (s && !used ? '<button type="button" class="btn btn--danger-ghost" data-action="delete-subject" data-id="' + s.id + '">Delete subject</button>' : '') +
      (s && used ? '<p class="form__hint">Used by ' + plural(used, 'entry', 'entries') + ', so it can be renamed but not deleted.</p>' : '') +
      '</form>');
  }

  function openExamForm(id) {
    var e = id ? findById(state.exams, id) : null;
    openModal(
      '<form data-form="exam" data-id="' + (e ? e.id : '') + '" novalidate>' +
      '<h2 class="form__title" id="modal-title">' + (e ? 'Edit exam' : 'Add an exam') + '</h2>' +
      '<label class="field"><span>Exam name</span>' +
      '<input name="name" type="text" autocomplete="off" required placeholder="e.g. Mid-term 1" value="' + esc(e ? e.name : '') + '"></label>' +
      subjectField(e ? e.subjectId : null, false) +
      '<label class="field"><span>Date</span>' +
      '<input name="date" type="date" required value="' + (e ? e.date : '') + '"></label>' +
      '<p class="form__error" role="alert" hidden></p>' +
      actionsRow(e ? 'Save changes' : 'Add exam') +
      (e ? '<button type="button" class="btn btn--danger-ghost" data-action="delete-exam" data-id="' + e.id + '">Delete exam</button>' : '') +
      '</form>');
  }

  function openSettings() {
    openModal(
      '<form data-form="name" data-mode="settings" novalidate>' +
      '<h2 class="form__title" id="modal-title">Settings</h2>' +
      '<label class="field"><span>Your name</span>' +
      '<input name="name" type="text" autocomplete="given-name" required value="' + esc(state.name) + '"></label>' +
      '<p class="form__error" role="alert" hidden></p>' +
      actionsRow('Save') +
      '</form>' +
      '<button type="button" class="btn btn--danger-ghost" data-action="reset">Reset all data</button>');
  }

  /* =========================================================
     Saving
     ========================================================= */

  function cleanName(v) {
    return String(v || '').trim().replace(/\s+/g, ' ');
  }

  function saveName(form) {
    var v = cleanName(new FormData(form).get('name'));
    if (!v) return fail(form, 'Please enter your name.');
    if (v.length > 40) return fail(form, 'Please keep it under 40 characters.');
    state.name = v;
    save();
    closeModal();
    if (form.dataset.mode === 'onboard') {
      try { window.history.replaceState(null, '', '#/home'); } catch (e) { /* file:// */ }
      renderScreen();
      announce('Welcome, ' + v + '. Add your first class or task to get started.');
    } else {
      renderScreen();
      announce('Name saved.');
    }
  }

  function saveClass(form) {
    var fd = new FormData(form);
    var subj = readSubject(form);
    var day = +fd.get('day');
    var start = String(fd.get('start') || '');
    var end = String(fd.get('end') || '');
    var room = cleanName(fd.get('room'));

    if (!subj.name) return fail(form, subj.pick === '__new' ? 'Name the new subject.' : 'Pick a subject for this class.');
    if (!start || !end) return fail(form, 'Add a start and an end time.');
    if (toMin(end) <= toMin(start)) return fail(form, 'The end time needs to be after the start time.');

    var subjectId = subj.id || ensureSubject(subj.name);
    var id = form.dataset.id;

    if (id) {
      var c = findById(state.classes, id);
      if (!c) return;
      c.subjectId = subjectId; c.day = day; c.start = start; c.end = end; c.room = room;
      announce('Class updated.');
    } else {
      state.classes.push({ id: uid('c_'), subjectId: subjectId, day: day, start: start, end: end, room: room });
      announce('Class added to ' + DAYS[day] + '.');
    }
    selectedDay = day;
    save();
    closeModal();
    renderScreen();
  }

  function saveTask(form) {
    var fd = new FormData(form);
    var title = cleanName(fd.get('title'));
    var subj = readSubject(form);
    var due = String(fd.get('due') || '');

    if (!title) return fail(form, 'Give the task a title.');
    if (!due) return fail(form, 'Pick a due date.');

    var subjectId = subj.name ? (subj.id || ensureSubject(subj.name)) : null;
    var id = form.dataset.id;

    if (id) {
      var t = findById(state.tasks, id);
      if (!t) return;
      t.title = title; t.subjectId = subjectId; t.due = due;
      announce('Task updated.');
    } else {
      state.tasks.push({ id: uid('t_'), title: title, subjectId: subjectId, due: due, done: false, doneAt: null });
      announce('Task added.');
    }
    save();
    closeModal();
    renderScreen();
  }

  function saveSession(form) {
    var fd = new FormData(form);
    var subj = readSubject(form);
    var minutes = Math.round(+fd.get('minutes'));
    var date = String(fd.get('date') || '');

    if (!subj.name) return fail(form, subj.pick === '__new' ? 'Name the new subject.' : 'Pick the subject you studied.');
    if (!minutes || minutes < 5) return fail(form, 'Log at least 5 minutes.');
    if (minutes > 600) return fail(form, 'That is more than 10 hours. Split it into shorter sessions.');
    if (!date) return fail(form, 'Pick the day you studied.');

    var subjectId = subj.id || ensureSubject(subj.name);
    var id = form.dataset.id;

    if (id) {
      var s = findById(state.sessions, id);
      if (!s) return;
      s.subjectId = subjectId; s.minutes = minutes; s.date = date;
      announce('Session updated.');
    } else {
      state.sessions.push({ id: uid('x_'), subjectId: subjectId, minutes: minutes, date: date });
      announce('Logged ' + fmtDur(minutes) + ' of ' + subj.name + '.');
    }
    save();
    closeModal();
    renderScreen();
  }

  function saveSubject(form) {
    var fd = new FormData(form);
    var name = cleanName(fd.get('name'));
    var goalRaw = fd.get('goal');
    var goal = goalRaw === null || goalRaw === '' ? 0 : +goalRaw;

    if (!name) return fail(form, 'Give the subject a name.');
    if (isNaN(goal) || goal < 0) return fail(form, 'The weekly goal has to be zero or more hours.');
    if (goal > 60) return fail(form, 'Please keep the weekly goal under 60 hours.');

    var id = form.dataset.id;
    var clash = state.subjects.filter(function (s) {
      return s.id !== id && s.name.toLowerCase() === name.toLowerCase();
    })[0];
    if (clash) return fail(form, 'You already have a subject called ' + clash.name + '.');

    if (id) {
      var s = subjById(id);
      if (!s) return;
      s.name = name;
      s.goal = goal;
      announce('Subject saved.');
    } else {
      state.subjects.push({ id: uid('s_'), name: name, goal: goal });
      announce('Subject added.');
    }
    save();
    closeModal();
    renderScreen();
  }

  function saveExam(form) {
    var fd = new FormData(form);
    var name = cleanName(fd.get('name'));
    var subj = readSubject(form);
    var date = String(fd.get('date') || '');

    if (!name) return fail(form, 'Give the exam a name.');
    if (!subj.name) return fail(form, subj.pick === '__new' ? 'Name the new subject.' : 'Pick the exam subject.');
    if (!date) return fail(form, 'Pick the exam date.');

    var subjectId = subj.id || ensureSubject(subj.name);
    var id = form.dataset.id;

    if (id) {
      var e = findById(state.exams, id);
      if (!e) return;
      e.name = name; e.subjectId = subjectId; e.date = date;
      announce('Exam updated.');
    } else {
      state.exams.push({ id: uid('e_'), name: name, subjectId: subjectId, date: date });
      announce('Exam added.');
    }
    save();
    closeModal();
    renderScreen();
  }

  /* =========================================================
     Rendering and routing
     ========================================================= */

  function route() {
    var h = String(window.location.hash || '').replace(/^#\/?/, '');
    return SCREENS.indexOf(h) >= 0 ? h : 'home';
  }

  function build(name) {
    if (name === 'home') return renderHome();
    if (name === 'timetable') return renderTimetable();
    if (name === 'tasks') return renderTasks();
    if (name === 'planner') return renderPlanner();
    if (name === 'progress') return renderProgress();
    return '';
  }

  function refreshSubjects() {
    subjectList.innerHTML = state.subjects.map(function (s) {
      return '<option value="' + esc(s.name) + '"></option>';
    }).join('');
  }

  function renderScreen() {
    var onboarded = !!state.name;
    var name = onboarded ? route() : 'onboarding';

    tabbar.hidden = !onboarded;

    var sections = document.querySelectorAll('.screen');
    for (var i = 0; i < sections.length; i++) {
      sections[i].hidden = sections[i].id !== 'screen-' + name;
    }

    var sec = document.getElementById('screen-' + name);
    sec.innerHTML = onboarded ? build(name) : renderOnboarding();

    Array.prototype.forEach.call(tabbar.querySelectorAll('.tab'), function (a) {
      if (a.dataset.tab === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    refreshSubjects();
  }

  function focusScreenTitle() {
    var sec = document.querySelector('.screen:not([hidden])');
    var h1 = sec && sec.querySelector('h1');
    if (h1) h1.focus({ preventScroll: true });
  }

  /* =========================================================
     Events
     ========================================================= */

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.dataset.action;
    var id = el.dataset.id;

    switch (action) {
      case 'skip':
        e.preventDefault();
        view.focus();
        break;
      case 'settings':
        openSettings();
        break;
      case 'close':
        closeModal();
        break;
      case 'go-planner':
        window.location.hash = '#/planner';
        break;

      case 'add-class':
        openClassForm(null, el.dataset.day);
        break;
      case 'edit-class':
        openClassForm(id);
        break;
      case 'delete-class':
        closeModal();
        confirmAction('Delete this class?', 'It will disappear from your timetable and from Home.', 'Delete class', function () {
          state.classes = state.classes.filter(function (x) { return x.id !== id; });
          save(); renderScreen(); announce('Class deleted.');
        });
        break;
      case 'pick-day':
        selectedDay = +el.dataset.day;
        renderScreen();
        var dayBtn = document.querySelector('[data-action="pick-day"][data-day="' + selectedDay + '"]');
        if (dayBtn) dayBtn.focus();
        break;

      case 'add-task':
        openTaskForm();
        break;
      case 'edit-task':
        openTaskForm(id);
        break;
      case 'toggle-task':
        var task = findById(state.tasks, id);
        if (!task) break;
        task.done = !task.done;
        task.doneAt = task.done ? isoOf(todayD()) : null;
        save();
        renderScreen();
        announce(task.done ? 'Task marked done.' : 'Task reopened.');
        var box = document.querySelector('[data-action="toggle-task"][data-id="' + id + '"]');
        if (box) box.focus();
        break;
      case 'delete-task':
        closeModal();
        confirmAction('Delete this task?', 'It will be removed from your list and from your task count.', 'Delete task', function () {
          state.tasks = state.tasks.filter(function (x) { return x.id !== id; });
          save(); renderScreen(); announce('Task deleted.');
        });
        break;
      case 'filter':
        taskFilter = el.dataset.filter;
        renderScreen();
        var chip = document.querySelector('[data-filter="' + taskFilter + '"]');
        if (chip) chip.focus();
        break;

      case 'add-session':
        openSessionForm();
        break;
      case 'set-minutes':
        var minsInput = modal.querySelector('input[name="minutes"]');
        if (minsInput) { minsInput.value = el.dataset.min; minsInput.focus(); }
        break;
      case 'delete-session':
        closeModal();
        confirmAction('Delete this session?', 'Its minutes come off your study hours and progress chart.', 'Delete session', function () {
          state.sessions = state.sessions.filter(function (x) { return x.id !== id; });
          save(); renderScreen(); announce('Session deleted.');
        });
        break;

      case 'add-subject':
        openSubjectForm();
        break;
      case 'edit-subject':
        openSubjectForm(id);
        break;
      case 'delete-subject':
        closeModal();
        confirmAction('Delete this subject?', 'It has nothing attached, so nothing else changes.', 'Delete subject', function () {
          state.subjects = state.subjects.filter(function (x) { return x.id !== id; });
          save(); renderScreen(); announce('Subject deleted.');
        });
        break;

      case 'add-exam':
        openExamForm();
        break;
      case 'edit-exam':
        openExamForm(id);
        break;
      case 'delete-exam':
        closeModal();
        confirmAction('Delete this exam?', 'Its countdown disappears from Home and Progress.', 'Delete exam', function () {
          state.exams = state.exams.filter(function (x) { return x.id !== id; });
          save(); renderScreen(); announce('Exam deleted.');
        });
        break;

      case 'reset':
        closeModal();
        confirmAction('Reset everything?',
          'Your name, classes, tasks, sessions and exams will be deleted from this browser. This cannot be undone.',
          'Reset all data', function () {
            state = blank();
            try { window.localStorage.removeItem(KEY); } catch (err) { /* ignore */ }
            taskFilter = 'all';
            selectedDay = null;
            try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (err) { /* ignore */ }
            renderScreen();
            announce('Everything reset.');
          });
        break;
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.matches && e.target.matches('select[name="subjectPick"]')) {
      syncNewSubject(e.target);
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    var type = form.dataset.form;
    if (type === 'name') saveName(form);
    else if (type === 'class') saveClass(form);
    else if (type === 'task') saveTask(form);
    else if (type === 'session') saveSession(form);
    else if (type === 'subject') saveSubject(form);
    else if (type === 'exam') saveExam(form);
  });

  modal.addEventListener('click', function (e) {
    if (e.target === modal) modal.close();
  });

  window.addEventListener('hashchange', function () {
    renderScreen();
    window.scrollTo(0, 0);
    focusScreenTitle();
  });

  /* =========================================================
     Start
     ========================================================= */

  renderScreen();

  if (!state.name) {
    var nameInput = document.querySelector('#screen-onboarding input[name="name"]');
    if (nameInput) nameInput.focus();
  }
})();
