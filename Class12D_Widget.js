
// Class 12D — BLACK PRO COMPACT
// Optimized for iPhone Medium widget
// Supabase + current lesson + progress + upcoming + statistics

const SUPABASE_URL = "https://mcugdqnnxryusaxqfavi.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_vY4gST4pc6IKXOXbAYQhgA_a3Y6VYls";
const SITE_URL = "https://garpi-1.github.io/Class/";

const DATA_URL =
  SUPABASE_URL + "/rest/v1/class_schedule?select=schedule,status&id=eq.12d";

const widget = new ListWidget();
widget.backgroundColor = new Color("#000000");
widget.setPadding(6, 10, 6, 10);
widget.url = SITE_URL;
widget.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);

const C = {
  white: "#FFFFFF",
  muted: "#BDBDBD",
  dim: "#777777",
  panel: "#111111",
  panel2: "#191919",
  line: "#383838",
  warning: "#F5B544"
};

function text(parent, value, size, color, bold = false) {
  const t = parent.addText(String(value ?? ""));
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = new Color(color);
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.6;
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

function convertLessons(raw) {
  return (raw || []).map(item => ({
    period: item[0],
    subject: item[1] || "Урок",
    room: item[2] || "",
    teacher: item[3] || "",
    start: item[4] || "",
    end: item[5] || ""
  }))
  .filter(l => l.start)
  .sort((a, b) => a.start.localeCompare(b.start));
}

// Compact current lesson card
function mainCard(lesson, isCurrent, percent, remaining) {
  const card = widget.addStack();
  card.layoutVertically();
  card.backgroundColor = new Color(C.panel);
  card.cornerRadius = 13;
  card.borderWidth = 1;
  card.borderColor = new Color("#484848");
  card.setPadding(5, 8, 5, 8);
  card.spacing = 2;

  // Status and percentage
  const top = card.addStack();
  top.layoutHorizontally();
  top.centerAlignContent();

  text(
    top,
    isCurrent ? "● ИДЁТ СЕЙЧАС" : "СЛЕДУЮЩИЙ УРОК",
    8,
    C.white,
    true
  );

  top.addSpacer();

  if (isCurrent) {
    text(top, Math.floor(percent) + "%", 13, C.white, true);
  }

  // Subject and remaining time
  const middle = card.addStack();
  middle.layoutHorizontally();
  middle.centerAlignContent();

  text(middle, lesson.subject, 18, C.white, true);

  middle.addSpacer();

  if (isCurrent) {
    text(middle, remaining + " мин. до конца", 9, C.muted, true);
  }

  // Lesson details
  const meta = card.addStack();
  meta.layoutHorizontally();
  meta.centerAlignContent();

  text(meta, lesson.start + " — " + lesson.end, 8, C.muted);

  if (lesson.room) {
    meta.addSpacer(5);
    text(meta, "·", 8, C.dim);
    meta.addSpacer(5);
    text(meta, "Каб. " + lesson.room, 8, C.muted);
  }

  // Progress bar
  if (isCurrent) {
    card.addSpacer(2);

    const barWidth = 245;
    const filledWidth = Math.max(1, barWidth * percent / 100);

    const bar = card.addStack();
    bar.layoutHorizontally();
    bar.size = new Size(barWidth, 4);
    bar.cornerRadius = 2;

    const filled = bar.addStack();
    filled.size = new Size(filledWidth, 4);
    filled.backgroundColor = new Color(C.white);
    filled.cornerRadius = 2;

    const rest = bar.addStack();
    rest.size = new Size(
      Math.max(1, barWidth - filledWidth),
      4
    );
    rest.backgroundColor = new Color(C.line);
    rest.cornerRadius = 2;
  }
}

// Compact upcoming lesson row
function lessonRow(lesson) {
  const row = widget.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();
  row.backgroundColor = new Color(C.panel2);
  row.cornerRadius = 8;
  row.setPadding(3, 6, 3, 6);

  const time = row.addStack();
  time.backgroundColor = new Color("#292929");
  time.cornerRadius = 6;
  time.setPadding(2, 5, 2, 5);

  text(time, lesson.start, 8, C.white, true);

  row.addSpacer(6);

  const marker = row.addStack();
  marker.size = new Size(2, 13);
  marker.backgroundColor = new Color(C.white);
  marker.cornerRadius = 1;

  row.addSpacer(6);

  text(row, lesson.subject, 9, C.white, true);

  row.addSpacer();

  if (lesson.room) {
    text(row, "Каб. " + lesson.room, 8, C.muted);
  }
}

// Compact statistics strip
function addStats(total, completed, remaining) {
  const panel = widget.addStack();
  panel.layoutHorizontally();
  panel.backgroundColor = new Color("#111111");
  panel.cornerRadius = 9;
  panel.borderWidth = 1;
  panel.borderColor = new Color("#303030");
  panel.setPadding(4, 6, 4, 6);

  function metric(label, value) {
    const col = panel.addStack();
    col.layoutVertically();
    col.centerAlignContent();

    text(col, label, 6, C.dim, true);
    col.addSpacer(1);
    text(col, value, 12, C.white, true);
  }

  metric("СЕГОДНЯ", total);

  panel.addSpacer();

  const divider1 = panel.addStack();
  divider1.size = new Size(1, 19);
  divider1.backgroundColor = new Color(C.line);

  panel.addSpacer();

  metric("ПРОЙДЕНО", completed);

  panel.addSpacer();

  const divider2 = panel.addStack();
  divider2.size = new Size(1, 19);
  divider2.backgroundColor = new Color(C.line);

  panel.addSpacer();

  metric("ОСТАЛОСЬ", remaining);
}

try {
  const req = new Request(DATA_URL);
  req.timeoutInterval = 20;
  req.method = "GET";
  req.headers = {
    "apikey": SUPABASE_PUBLIC_KEY,
    "Authorization": "Bearer " + SUPABASE_PUBLIC_KEY
  };

  const result = await req.loadJSON();

  if (!Array.isArray(result) ||
      !result.length ||
      !result[0].schedule) {
    throw new Error("Расписание не найдено");
  }

  const schedule = result[0].schedule;
  const status = result[0].status || "ok";

  const today = new Date();
  const dayKey = String(today.getDay());

  const lessons = convertLessons(schedule[dayKey] || []);
  const now = nowMinutes();

  const current = lessons.find(l =>
    minutes(l.start) <= now &&
    now < minutes(l.end)
  );

  const next = lessons.find(l => minutes(l.start) > now);

  const family = config.widgetFamily;
  const isSmall = family === "small";
  const isLarge = family === "large";

  // HEADER: one line
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();

  text(header, "CLASS 12D", 9, C.white, true);
  header.addSpacer();

  text(
    header,
    today.toLocaleDateString("ru-RU", {
      weekday: "short",
      day: "numeric",
      month: "short"
    }).toUpperCase(),
    8,
    C.muted,
    true
  );

  header.addSpacer();

  text(
    header,
    today.toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit"
    }),
    12,
    C.white,
    true
  );

  // WARNING
  if (status === "Имеются изменения") {
    widget.addSpacer(3);

    const warning = widget.addStack();
    warning.backgroundColor = new Color("#302514");
    warning.cornerRadius = 6;
    warning.setPadding(3, 6, 3, 6);

    text(warning, "⚠ ИМЕЮТСЯ ИЗМЕНЕНИЯ", 7, C.warning, true);
  }

  widget.addSpacer(4);

  // MAIN LESSON
  if (current || next) {
    const shown = current || next;
    const isCurrent = Boolean(current);

    let percent = 0;
    let remainingTime = 0;

    if (isCurrent) {
      const start = minutes(current.start);
      const end = minutes(current.end);

      percent = Math.max(
        0,
        Math.min(100, ((now - start) / (end - start)) * 100)
      );

      remainingTime = Math.max(0, Math.ceil(end - now));
    }

    mainCard(shown, isCurrent, percent, remainingTime);

    // UPCOMING LESSONS
    if (!isSmall) {
      const upcoming = lessons.filter(l =>
        isCurrent
          ? minutes(l.start) >= minutes(current.end)
          : minutes(l.start) > minutes(next.start)
      );

      if (upcoming.length) {
        widget.addSpacer(3);

        const label = widget.addStack();
        label.layoutHorizontally();
        label.centerAlignContent();

        text(label, "СЛЕДУЮЩИЕ УРОКИ", 7, C.muted, true);

        label.addSpacer();

        text(
          label,
          Math.min(upcoming.length, isLarge ? 4 : 2) + " ДАЛЕЕ",
          7,
          C.dim
        );

        widget.addSpacer(2);

        const count = isLarge ? 4 : 2;

        for (const lesson of upcoming.slice(0, count)) {
          lessonRow(lesson);
          widget.addSpacer(2);
        }
      }
    }

  } else {
    const message = widget.addStack();
    message.layoutVertically();
    message.backgroundColor = new Color(C.panel);
    message.cornerRadius = 10;
    message.setPadding(7, 8, 7, 8);

    text(
      message,
      lessons.length ? "УРОКИ ЗАКОНЧИЛИСЬ" : "СЕГОДНЯ НЕТ УРОКОВ",
      9,
      C.white,
      true
    );

    message.addSpacer(2);

    text(
      message,
      lessons.length ? "Хорошего дня!" : "Расписание пустое",
      12,
      C.muted
    );
  }

  // STATISTICS
  if (!isSmall) {
    const completed = lessons.filter(l =>
      Number.isFinite(minutes(l.end)) &&
      minutes(l.end) <= now
    ).length;

    const remaining = Math.max(0, lessons.length - completed);

    widget.addSpacer(3);
    addStats(lessons.length, completed, remaining);
  }

  // LARGE FOOTER
  if (isLarge) {
    widget.addSpacer();

    const line = widget.addStack();
    line.size = new Size(0, 1);
    line.backgroundColor = new Color(C.line);

    widget.addSpacer(3);

    text(
      widget,
      "CLASS 12D · НАЖМИ, ЧТОБЫ ОТКРЫТЬ РАСПИСАНИЕ",
      7,
      C.dim,
      true
    );
  }

} catch (error) {
  text(widget, "CLASS 12D", 10, C.white, true);
  widget.addSpacer(5);

  text(
    widget,
    "Не удалось загрузить расписание",
    11,
    C.white,
    true
  );

  widget.addSpacer(3);

  text(
    widget,
    "Проверь подключение к Supabase.",
    8,
    C.muted
  );
}

Script.setWidget(widget);
Script.complete();
