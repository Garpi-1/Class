// Class 12D — текущий и следующий урок
// Добавь schedule.json в корень GitHub-репозитория и укажи URL ниже.

const DATA_URL = "https://raw.githubusercontent.com/Garpi-1/Class/main/schedule.json";
const SITE_URL = "https://garpi-1.github.io/Class/";

const widget = new ListWidget();
widget.backgroundColor = new Color("#080A0F");
widget.setPadding(14, 16, 14, 16);
widget.url = SITE_URL;
widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

function addText(parent, text, size, color, bold = false) {
  const t = parent.addText(String(text));
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = new Color(color);
  t.lineLimit = 1;
  return t;
}

function mins(time) {
  if (!time) return NaN;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function timeNow() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

function fmtDate(d) {
  return d.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
}

function timeText(s, e) {
  return `${s}–${e}`;
}

function lessonStatus(lessons, now) {
  const current = lessons.find(l => mins(l.start) <= now && now < mins(l.end));
  const next = lessons.find(l => mins(l.start) > now);
  return { current, next };
}

try {
  const req = new Request(DATA_URL);
  req.timeoutInterval = 15;
  const schedule = await req.loadJSON();

  const today = new Date().getDay().toString();
  const lessons = (schedule.days && schedule.days[today] ? schedule.days[today] : [])
    .slice()
    .sort((a, b) => a.start.localeCompare(b.start));

  const now = timeNow();
  const { current, next } = lessonStatus(lessons, now);

  const top = widget.addStack();
  top.layoutHorizontally();
  top.centerAlignContent();
  addText(top, "CLASS 12D", 10, "#9AA4B2", true);
  top.addSpacer();
  addText(top, new Date().toLocaleTimeString("ru-RU", {hour:"2-digit", minute:"2-digit"}), 13, "#FFFFFF", true);

  widget.addSpacer(7);
  addText(widget, fmtDate(new Date()).toUpperCase(), 10, "#AAB4C2", true);
  widget.addSpacer(6);

  if (current) {
    const row = widget.addStack();
    row.layoutHorizontally();
    row.centerAlignContent();

    const ring = row.addProgress(
      Math.max(0, Math.min(100, (now - mins(current.start)) / (mins(current.end) - mins(current.start)) * 100)),
      { style: "circular", progressColor: new Color("#168CFF"), trackColor: new Color("#252B36"), thickness: 4 }
    );
    ring.size = new Size(58, 58);
    ring.addSpacer(0);

    row.addSpacer(12);
    const info = row.addStack();
    info.layoutVertically();
    info.spacing = 3;
    addText(info, timeText(current.start, current.end), 10, "#9AA4B2", true);
    addText(info, current.subject, 20, "#FFFFFF", true);
    const meta = [current.room ? "Каб. " + current.room : "", current.teacher || ""].filter(Boolean).join(" · ");
    if (meta) addText(info, meta, 10, "#B8C2D0");
    addText(info, "ТЕКУЩИЙ УРОК", 9, "#168CFF", true);
  } else {
    addText(widget, next ? "СЛЕДУЮЩИЙ УРОК" : "УРОКИ ЗАКОНЧИЛИСЬ", 10, "#9AA4B2", true);
    widget.addSpacer(4);
    if (next) {
      addText(widget, next.start + " · " + next.subject, 18, "#FFFFFF", true);
      const meta = [next.room ? "Каб. " + next.room : "", next.teacher || ""].filter(Boolean).join(" · ");
      if (meta) addText(widget, meta, 10, "#B8C2D0");
    } else {
      addText(widget, "На сегодня больше нет уроков", 14, "#FFFFFF", true);
    }
  }

  widget.addSpacer(8);
  const divider = widget.addStack();
  divider.size = new Size(0, 1);
  divider.backgroundColor = new Color("#2A303B");
  widget.addSpacer(6);

  const family = config.widgetFamily;
  const visible = family === "large" ? 6 : 3;
  const startIndex = current ? lessons.indexOf(current) : next ? lessons.indexOf(next) : 0;
  const displayLessons = lessons.slice(Math.max(0, startIndex), Math.max(0, startIndex) + visible);

  for (const l of displayLessons) {
    const line = widget.addStack();
    line.layoutHorizontally();
    line.centerAlignContent();
    const isCurrent = l === current;
    addText(line, l.start, 10, isCurrent ? "#168CFF" : "#8994A3", true);
    line.addSpacer(8);
    const title = line.addText(l.subject);
    title.font = isCurrent ? Font.boldSystemFont(11) : Font.systemFont(11);
    title.textColor = new Color(isCurrent ? "#FFFFFF" : "#D0D6DF");
    title.lineLimit = 1;
    line.addSpacer();
    addText(line, l.room || "", 9, "#8994A3");
    widget.addSpacer(4);
  }

} catch (e) {
  addText(widget, "CLASS 12D", 10, "#9AA4B2", true);
  widget.addSpacer(8);
  addText(widget, "Не удалось загрузить расписание", 14, "#FFFFFF", true);
  widget.addSpacer(5);
  addText(widget, "Проверь, что schedule.json загружен в корень GitHub.", 10, "#AAB4C2");
}

Script.setWidget(widget);
Script.complete();
