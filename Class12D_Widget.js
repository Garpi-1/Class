
// Class 12D — Scriptable Widget
// BLACK PRO — full redesign with daily statistics
// Supabase + current lesson + progress + upcoming lessons + stats

const SUPABASE_URL = "https://mcugdqnnxryusaxqfavi.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_vY4gST4pc6IKXOXbAYQhgA_a3Y6VYls";
const SITE_URL = "https://garpi-1.github.io/Class/";

const DATA_URL =
  SUPABASE_URL + "/rest/v1/class_schedule?select=schedule,status&id=eq.12d";

const widget = new ListWidget();
widget.backgroundColor = new Color("#000000");
widget.setPadding(9, 12, 9, 12);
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
  t.font = bold
    ? Font.boldSystemFont(size)
    : Font.systemFont(size);
  t.textColor = new Color(color);
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.65;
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

function dateLabel(d) {
  return d.toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
}

// MAIN LESSON CARD
function mainCard(lesson, isCurrent, percent, remaining, isSmall) {
  const card = widget.addStack();
  card.layoutVertically();
  card.backgroundColor = new Color(C.panel);
  card.cornerRadius = 16;
  card.borderWidth = 1;
  card.borderColor = new Color("#484848");
  card.setPadding(8, 10, 8, 10);
  card.spacing = 3;

  const top = card.addStack();
  top.layoutHorizontally();
  top.centerAlignContent();

  text(
    top,
    isCurrent ? "●  ИДЁТ СЕЙЧАС" : "СЛЕДУЮЩИЙ УРОК",
    9,
    C.white,
    true
  );

  top.addSpacer();

  if (isCurrent) {
    text(top, Math.floor(percent) + "%", 16, C.white, true);
  }

  const middle = card.addStack();
  middle.layoutHorizontally();
  middle.centerAlignContent();

  const subject = middle.addStack();
  subject.layoutVertically();

  text(
    subject,
    lesson.subject,
    isSmall ? 18 : 22,
    C.white,
    true
  );

  const meta = subject.addStack();
  meta.layoutHorizontally();
  meta.centerAlignContent();

  text(
    meta,
    lesson.start + " — " + lesson.end,
    9,
    C.muted
  );

  if (lesson.room) {
    meta.addSpacer(5);
    text(meta, "·", 9, C.dim);
    meta.addSpacer(5);
    text(meta, "Каб. " + lesson.room, 9, C.muted);
  }

  middle.addSpacer();

  if (isCurrent) {
    const timeInfo = middle.addStack();
    timeInfo.layoutVertically();
    timeInfo.centerAlignContent();

    text(
      timeInfo,
      remaining + " мин.",
      12,
      C.white,
      true
    );

    text(timeInfo, "до конца", 8, C.dim);
  }

  if (isCurrent) {
    const barWidth = isSmall ? 105 : 260;
    const filledWidth = Math.max(
      1,
      barWidth * percent / 100
    );

    const bar = card.addStack();
    bar.layoutHorizontally();
    bar.size = new Size(barWidth, 5);
    bar.cornerRadius = 3;

    const filled = bar.addStack();
    filled.size = new Size(filledWidth, 5);
    filled.backgroundColor = new Color(C.white);
    filled.cornerRadius = 3;

    const rest = bar.addStack();
    rest.size = new Size(
      Math.max(1, barWidth - filledWidth),
      5
    );
    rest.backgroundColor = new Color(C.line);
    rest.cornerRadius = 3;
  }
}

// UPCOMING LESSON ROW
function lessonRow(lesson, compact) {
  const row = widget.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();
  row.backgroundColor = new Color(C.panel2);
  row.cornerRadius = 10;
  row.setPadding(5, 8, 5, 8);

  const time = row.addStack();
  time.backgroundColor = new Color("#292929");
  time.cornerRadius = 7;
  time.setPadding(3, 6, 3, 6);

  text(time, lesson.start, 9, C.white, true);

  row.addSpacer(7);

  const marker = row.addStack();
  marker.size = new Size(3, 17);
  marker.backgroundColor = new Color(C.white);
  marker.cornerRadius = 2;

  row.addSpacer(7);

  text(
    row,
    lesson.subject,
    compact ? 10 : 12,
    C.white,
    true
  );

  row.addSpacer();

  if (lesson.room) {
    text(row, "Каб. " + lesson.room, 8, C.muted);
  }
}

// DAILY STATISTICS
function addStats(total, completed, remaining) {
  const panel = widget.addStack();
  panel.layoutHorizontally();
  panel.backgroundColor = new Color(C.panel);
  panel.cornerRadius = 12;
  panel.borderWidth = 1;
  panel.borderColor = new Color("#303030");
  panel.setPadding(7, 7, 7, 7);

  function metric(label, value) {
    const col = panel.addStack();
    col.layoutVertically();
    col.centerAlignContent();

    text(col, label, 7, C.dim, true);
    col.addSpacer(2);
    text(col, value, 16, C.white, true);
  }

  metric("СЕГОДНЯ", total);

  panel.addSpacer();

  const divider1 = panel.addStack();
  divider1.size = new Size(1, 25);
  divider1.backgroundColor = new Color(C.line);

  panel.addSpacer();

  metric("ПРОЙДЕНО", completed);

  panel.addSpacer();

  const divider2 = panel.addStack();
  divider2.size = new Size(1, 25);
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

  // HEADER
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();

  const heading = header.addStack();
  heading.layoutVertically();

  text(heading, "CLASS 12D", 11, C.white, true);

  text(
    heading,
    dateLabel(today).toUpperCase(),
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
    16,
    C.white,
    true
  );

  widget.addSpacer(6);

  // WARNING
  if (status === "Имеются изменения") {
    const warning = widget.addStack();
    warning.backgroundColor = new Color("#302514");
    warning.cornerRadius = 8;
    warning.setPadding(5, 8, 5, 8);

    text(warning, "⚠ ИМЕЮТСЯ ИЗМЕНЕНИЯ", 9, C.warning, true);

    widget.addSpacer(5);
  }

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

    mainCard(
      shown,
      isCurrent,
      percent,
      remainingTime,
      isSmall
    );

    // UPCOMING LESSONS
    if (!isSmall) {
      const upcoming = lessons.filter(l =>
        isCurrent
          ? minutes(l.start) >= minutes(current.end)
          : minutes(l.start) > minutes(next.start)
      );

      if (upcoming.length) {
        widget.addSpacer(5);

        text(widget, "СЛЕДУЮЩИЕ УРОКИ", 8, C.muted, true);

        widget.addSpacer(3);

        const count = isLarge ? 3 : 2;

        for (const lesson of upcoming.slice(0, count)) {
          lessonRow(lesson, !isLarge);
          widget.addSpacer(3);
        }
      }
    }

  } else {
    const message = widget.addStack();
    message.layoutVertically();
    message.backgroundColor = new Color(C.panel);
    message.cornerRadius = 14;
    message.setPadding(10, 10, 10, 10);

    text(
      message,
      lessons.length ? "УРОКИ ЗАКОНЧИЛИСЬ" : "СЕГОДНЯ НЕТ УРОКОВ",
      11,
      C.white,
      true
    );

    message.addSpacer(3);

    text(
      message,
      lessons.length ? "Хорошего дня!" : "Расписание пустое",
      14,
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

    widget.addSpacer(5);
    addStats(lessons.length, completed, remaining);
  }

  // LARGE FOOTER
  if (isLarge) {
    widget.addSpacer();

    const line = widget.addStack();
    line.size = new Size(0, 1);
    line.backgroundColor = new Color(C.line);

    widget.addSpacer(5);

    text(
      widget,
      "CLASS 12D  ·  НАЖМИ, ЧТОБЫ ОТКРЫТЬ РАСПИСАНИЕ",
      8,
      C.dim,
      true
    );
  }

} catch (error) {
  text(widget, "CLASS 12D", 11, C.white, true);
  widget.addSpacer(8);

  text(
    widget,
    "Не удалось загрузить расписание",
    12,
    C.white,
    true
  );

  widget.addSpacer(4);

  text(
    widget,
    "Проверь подключение к Supabase.",
    9,
    C.muted
  );
}

Script.setWidget(widget);
Script.complete();
