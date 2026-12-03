// Class 12D — Glass widget, design 1
// Displays the next lesson in a large highlighted card.
// Schedule source: schedule.json in the GitHub repository.

const DATA_URL = "https://raw.githubusercontent.com/Garpi-1/Class/main/schedule.json";
const SITE_URL = "https://garpi-1.github.io/Class/";

const widget = new ListWidget();
widget.backgroundColor = new Color("#0B1020");
widget.setPadding(15, 16, 15, 16);
widget.url = SITE_URL;
widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

const C = {
  white: "#F7F8FC",
  muted: "#A6B0C4",
  dim: "#77839B",
  violet: "#B58CFF",
  blue: "#5A9BFF",
  panel: "#171A35",
  line: "#353454",
  pill: "#252943"
};

function text(parent, value, size, color, bold = false) {
  const t = parent.addText(String(value ?? ""));
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = new Color(color);
  t.lineLimit = 1;
  return t;
}
function parseTime(value) {
  if (!value) return NaN;
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}
function clockMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}
function todayKey() {
  // schedule.json keys: 0=Sunday, 1=Monday ... 6=Saturday
  return String(new Date().getDay());
}
function formatDate(d) {
  return d.toLocaleDateString("ru-RU", {
    weekday: "long", day: "numeric", month: "long"
  }).toUpperCase();
}
function lessonLabel(l) {
  return l.subject || "Урок";
}
function roomLabel(l) {
  return l.room ? "Каб. " + l.room : "Кабинет не указан";
}
function makePill(parent, value) {
  const s = parent.addStack();
  s.backgroundColor = new Color(C.pill);
  s.cornerRadius = 11;
  s.setPadding(6, 9, 6, 9);
  text(s, value, 10, C.muted, true);
  return s;
}
function addRule(parent) {
  const r = parent.addStack();
  r.size = new Size(0, 1);
  r.backgroundColor = new Color(C.line);
}
function getNext(lessons, now) {
  // Current lesson is not labelled as "next"; show the first lesson
  // whose start is still in the future. If a lesson is in progress,
  // the card remains focused on the next upcoming lesson.
  return lessons.find(l => parseTime(l.start) > now);
}

try {
  const req = new Request(DATA_URL);
  req.timeoutInterval = 20;
  const schedule = await req.loadJSON();

  const lessons = (schedule.days?.[todayKey()] || [])
    .slice()
    .sort((a, b) => a.start.localeCompare(b.start));

  const now = clockMinutes();
  const next = getNext(lessons, now);
  const remaining = next ? lessons.filter(l => parseTime(l.start) > parseTime(next.start)) : [];

  // Header
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  text(header, "CLASS 12D", 11, C.muted, true);
  header.addSpacer();
  text(header, new Date().toLocaleTimeString("ru-RU", {
    hour: "2-digit", minute: "2-digit"
  }), 14, C.white, true);

  widget.addSpacer(7);
  text(widget, formatDate(new Date()), 10, C.muted, true);
  widget.addSpacer(9);

  if (next) {
    // Main highlighted card
    const card = widget.addStack();
    card.layoutVertically();
    card.backgroundColor = new Color(C.panel);
    card.cornerRadius = 19;
    card.setPadding(12, 13, 12, 13);
    card.borderWidth = 1;
    card.borderColor = new Color("#514477");

    const tag = card.addStack();
    tag.layoutHorizontally();
    tag.centerAlignContent();
    tag.backgroundColor = new Color("#382B5E");
    tag.cornerRadius = 10;
    tag.setPadding(5, 8, 5, 8);
    text(tag, "СЛЕДУЮЩИЙ УРОК", 9, C.violet, true);

    card.addSpacer(7);
    const title = card.addText(`${next.start} · ${lessonLabel(next)}`);
    title.font = Font.boldSystemFont(19);
    title.textColor = new Color(C.white);
    title.lineLimit = 2;

    card.addSpacer(5);
    const metaRow = card.addStack();
    metaRow.layoutHorizontally();
    metaRow.centerAlignContent();
    text(metaRow, roomLabel(next), 11, C.violet, true);
    if (next.teacher) {
      metaRow.addSpacer(7);
      text(metaRow, "·", 11, C.dim);
      metaRow.addSpacer(7);
      text(metaRow, next.teacher, 11, C.muted);
    }

    widget.addSpacer(10);
    text(widget, "ПОСЛЕ НЕГО", 10, C.muted, true);
    widget.addSpacer(5);

    const family = config.widgetFamily;
    const maxRows = family === "large" ? 4 : 2;
    const rows = remaining.slice(0, maxRows);

    for (const lesson of rows) {
      const row = widget.addStack();
      row.layoutHorizontally();
      row.centerAlignContent();

      const timePill = row.addStack();
      timePill.backgroundColor = new Color(C.pill);
      timePill.cornerRadius = 9;
      timePill.setPadding(5, 7, 5, 7);
      text(timePill, lesson.start, 10, C.muted, true);

      row.addSpacer(8);
      const subject = row.addText(lessonLabel(lesson));
      subject.font = Font.systemFont(11);
      subject.textColor = new Color(C.white);
      subject.lineLimit = 1;
      row.addSpacer();
      if (lesson.room) text(row, lesson.room, 10, C.dim);
      widget.addSpacer(5);
    }

    if (remaining.length === 0) {
      text(widget, "Это последний урок на сегодня", 11, C.muted);
    }
  } else {
    // No upcoming lessons: report the day status and show the final lesson.
    const allDone = lessons.length > 0 && lessons.every(l => parseTime(l.end) <= now);
    text(widget, allDone ? "УРОКИ ЗАКОНЧИЛИСЬ" : "СЕГОДНЯ НЕТ УРОКОВ", 11, C.violet, true);
    widget.addSpacer(8);
    text(widget, allDone ? "Хорошего дня!" : "Расписание на сегодня пустое", 17, C.white, true);
    if (lessons.length) {
      widget.addSpacer(8);
      const last = lessons[lessons.length - 1];
      text(widget, `Последний урок: ${last.start} · ${lessonLabel(last)}`, 11, C.muted);
    }
  }

  widget.addSpacer();
  addRule(widget);
  widget.addSpacer(6);
  const footer = widget.addStack();
  footer.layoutHorizontally();
  footer.centerAlignContent();
  text(footer, "ОТКРЫТЬ РАСПИСАНИЕ", 9, C.dim, true);
  footer.addSpacer();
  text(footer, "↗", 11, C.violet, true);

} catch (error) {
  text(widget, "CLASS 12D", 11, C.muted, true);
  widget.addSpacer(8);
  text(widget, "Не удалось загрузить расписание", 14, C.white, true);
  widget.addSpacer(5);
  text(widget, "Проверь, что schedule.json доступен на GitHub.", 10, C.muted);
}

Script.setWidget(widget);
Script.complete();
