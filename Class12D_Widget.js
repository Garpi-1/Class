// Class 12D — compact Scriptable widget (fits the medium Home Screen frame)
// Keep the Scriptable loader unchanged. Upload this file to GitHub as:
// Class12D_Widget.js

const DATA_URL = "https://raw.githubusercontent.com/Garpi-1/Class/main/schedule.json";
const SITE_URL = "https://garpi-1.github.io/Class/";

const widget = new ListWidget();
widget.backgroundColor = new Color("#0B1020");
widget.setPadding(10, 14, 10, 14);
widget.url = SITE_URL;
widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

const C = {
  white: "#F7F8FC",
  muted: "#A6B0C4",
  dim: "#77839B",
  violet: "#B58CFF",
  panel: "#171A35",
  line: "#353454",
  pill: "#252943"
};

function addText(parent, value, size, color, bold = false) {
  const t = parent.addText(String(value ?? ""));
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = new Color(color);
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.75;
  return t;
}
function minutes(value) {
  if (!value) return NaN;
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}
function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}
function dateLabel(d) {
  return d.toLocaleDateString("ru-RU", {
    weekday: "long", day: "numeric", month: "long"
  });
}
function roomLabel(l) {
  return l.room ? "Каб. " + l.room : "Каб. —";
}
function subjectLabel(l) {
  return l.subject || "Урок";
}
function row(parent, lesson, compact = false) {
  const r = parent.addStack();
  r.layoutHorizontally();
  r.centerAlignContent();

  const time = r.addStack();
  time.backgroundColor = new Color(C.pill);
  time.cornerRadius = 8;
  time.setPadding(4, 6, 4, 6);
  addText(time, lesson.start, compact ? 9 : 10, C.muted, true);

  r.addSpacer(7);
  const title = r.addText(subjectLabel(lesson));
  title.font = Font.systemFont(compact ? 10 : 11);
  title.textColor = new Color(C.white);
  title.lineLimit = 1;
  title.minimumScaleFactor = 0.7;
  r.addSpacer(5);
  if (lesson.room) addText(r, lesson.room, compact ? 9 : 10, C.dim);
}
function getNext(lessons, now) {
  return lessons.find(l => minutes(l.start) > now);
}

try {
  const req = new Request(DATA_URL);
  req.timeoutInterval = 20;
  const schedule = await req.loadJSON();

  const dayKey = String(new Date().getDay()); // schedule: 0=Sun ... 6=Sat
  const lessons = (schedule.days?.[dayKey] || [])
    .slice()
    .sort((a, b) => a.start.localeCompare(b.start));

  const now = nowMinutes();
  const next = getNext(lessons, now);
  const family = config.widgetFamily;
  const isSmall = family === "small";
  const isLarge = family === "large";

  // Slim header: class name and current time.
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  addText(header, "CLASS 12D", 10, C.muted, true);
  header.addSpacer();
  addText(header, new Date().toLocaleTimeString("ru-RU", {
    hour: "2-digit", minute: "2-digit"
  }), 12, C.white, true);

  widget.addSpacer(3);
  addText(widget, dateLabel(new Date()).toUpperCase(), 9, C.muted, true);
  widget.addSpacer(5);

  if (!next) {
    addText(widget, lessons.length ? "УРОКИ ЗАКОНЧИЛИСЬ" : "СЕГОДНЯ НЕТ УРОКОВ", 11, C.violet, true);
    widget.addSpacer(4);
    addText(widget, lessons.length ? "Хорошего дня!" : "Расписание пустое", 15, C.white, true);
  } else {
    // Compact next-lesson panel sized for the medium widget.
    const card = widget.addStack();
    card.layoutVertically();
    card.backgroundColor = new Color(C.panel);
    card.cornerRadius = 14;
    card.setPadding(7, 9, 7, 9);
    card.borderWidth = 1;
    card.borderColor = new Color("#514477");

    const tag = card.addStack();
    tag.layoutHorizontally();
    tag.centerAlignContent();
    addText(tag, "СЛЕДУЮЩИЙ УРОК", 8, C.violet, true);

    card.addSpacer(3);
    const title = card.addText(`${next.start} · ${subjectLabel(next)}`);
    title.font = Font.boldSystemFont(isSmall ? 13 : 16);
    title.textColor = new Color(C.white);
    title.lineLimit = 1;
    title.minimumScaleFactor = 0.68;

    card.addSpacer(2);
    const meta = card.addStack();
    meta.layoutHorizontally();
    meta.centerAlignContent();
    addText(meta, roomLabel(next), 9, C.violet, true);
    if (next.teacher) {
      meta.addSpacer(5);
      addText(meta, "·", 9, C.dim);
      meta.addSpacer(5);
      addText(meta, next.teacher, 9, C.muted);
    }

    if (!isSmall) {
      const remaining = lessons.filter(l => minutes(l.start) > minutes(next.start));
      if (remaining.length) {
        widget.addSpacer(5);
        const rowsToShow = isLarge ? 4 : 2;
        for (const lesson of remaining.slice(0, rowsToShow)) {
          row(widget, lesson, !isLarge);
          widget.addSpacer(isLarge ? 4 : 2);
        }
      }
    }
  }

  if (isLarge) {
    widget.addSpacer();
    const rule = widget.addStack();
    rule.size = new Size(0, 1);
    rule.backgroundColor = new Color(C.line);
    widget.addSpacer(5);
    addText(widget, "НАЖМИ, ЧТОБЫ ОТКРЫТЬ РАСПИСАНИЕ", 8, C.dim, true);
  }
} catch (error) {
  addText(widget, "CLASS 12D", 10, C.muted, true);
  widget.addSpacer(6);
  addText(widget, "Не удалось загрузить расписание", 12, C.white, true);
  widget.addSpacer(3);
  addText(widget, "Проверь доступность schedule.json на GitHub.", 9, C.muted);
}

Script.setWidget(widget);
Script.complete();
