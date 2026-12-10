// CLASS 12D — BLACK PRO COMPACT
// VERSION: NO-STATS-2026
// Current lesson + upcoming lessons
// Supabase weekly archive + progress bar + status warning

const SUPABASE_URL = "https://mcugdqnnxryusaxqfavi.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_vY4gST4pc6IKXOXbAYQhgA_a3Y6VYls";
const SITE_URL = "https://garpi-1.github.io/Class/";

const LEGACY_DATA_URL =
  SUPABASE_URL + "/rest/v1/class_schedule?select=schedule,status&id=eq.12d";

function localDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function mondayDateKey(date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = monday.getDay();
  monday.setDate(monday.getDate() + (day === 0 ? -6 : 1 - day));
  return localDateKey(monday);
}

const WEEK_START = mondayDateKey(new Date());

const WEEK_DATA_URL =
  SUPABASE_URL +
  "/rest/v1/class_schedule_weeks?select=schedule,status&week_start=eq." +
  encodeURIComponent(WEEK_START) +
  "&limit=1";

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

// CURRENT / NEXT LESSON CARD
// Accepts one lesson or several lessons happening at the same time.
function mainCard(lessonGroup, isCurrent, percent, remaining) {
  const group = Array.isArray(lessonGroup) ? lessonGroup : [lessonGroup];
  const first = group[0];

  const card = widget.addStack();
  card.layoutVertically();
  card.backgroundColor = new Color(C.panel);
  card.cornerRadius = 13;
  card.borderWidth = 1;
  card.borderColor = new Color("#484848");
  card.setPadding(5, 8, 5, 8);
  card.spacing = 2;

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

  if (group.length === 1) {
    const middle = card.addStack();
    middle.layoutHorizontally();
    middle.centerAlignContent();

    text(middle, first.subject, 18, C.white, true);

    middle.addSpacer();

    if (isCurrent) {
      text(middle, remaining + " мин. до конца", 9, C.muted, true);
    }

    const meta = card.addStack();
    meta.layoutHorizontally();
    meta.centerAlignContent();

    text(meta, first.start + " — " + first.end, 8, C.muted);

    if (first.room) {
      meta.addSpacer(5);
      text(meta, "·", 8, C.dim);
      meta.addSpacer(5);
      text(meta, "Каб. " + first.room, 8, C.muted);
    }
  } else {
    // Simultaneous lessons: show each subject and its own room.
    for (const lesson of group) {
      const lessonLine = card.addStack();
      lessonLine.layoutHorizontally();
      lessonLine.centerAlignContent();

      text(lessonLine, lesson.subject, 14, C.white, true);

      lessonLine.addSpacer();

      if (lesson.room) {
        text(lessonLine, "Каб. " + lesson.room, 8, C.muted);
      }
    }

    const meta = card.addStack();
    meta.layoutHorizontally();
    meta.centerAlignContent();

    text(meta, first.start + " — " + first.end, 8, C.muted);

    meta.addSpacer();

    if (isCurrent) {
      text(meta, remaining + " мин. до конца", 9, C.muted, true);
    } else {
      text(meta, group.length + " урока одновременно", 8, C.muted);
    }
  }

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

// UPCOMING LESSON ROW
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

try {
  const headers = {
    "apikey": SUPABASE_PUBLIC_KEY,
    "Authorization": "Bearer " + SUPABASE_PUBLIC_KEY,
    "Cache-Control": "no-cache",
    "Pragma": "no-cache"
  };

  // Сначала загружаем архив текущей недели.
  let rowData = null;

  const weekReq = new Request(WEEK_DATA_URL);
  weekReq.timeoutInterval = 20;
  weekReq.method = "GET";
  weekReq.headers = headers;

  const weekResult = await weekReq.loadJSON();

  if (
    Array.isArray(weekResult) &&
    weekResult.length &&
    weekResult[0].schedule
  ) {
    rowData = weekResult[0];
  } else {
    // Резервный источник — старая таблица.
    const legacyReq = new Request(LEGACY_DATA_URL);
    legacyReq.timeoutInterval = 20;
    legacyReq.method = "GET";
    legacyReq.headers = headers;

    const legacyResult = await legacyReq.loadJSON();

    if (
      Array.isArray(legacyResult) &&
      legacyResult.length &&
      legacyResult[0].schedule
    ) {
      rowData = legacyResult[0];
    }
  }

  if (!rowData || !rowData.schedule) {
    throw new Error("Расписание текущей недели не найдено");
  }

  const schedule = rowData.schedule;
  const status = rowData.status || "ok";

  const today = new Date();
  const dayKey = String(today.getDay());

  const lessons = convertLessons(schedule[dayKey] || []);
  const now = nowMinutes();

  // Показываем все уроки, которые идут прямо сейчас.
  // Это поддерживает как полностью совпадающие, так и частично пересекающиеся интервалы.
  const currentLessons = lessons.filter(l =>
    minutes(l.start) <= now &&
    now < minutes(l.end)
  );

  // Если сейчас нет урока, собираем все уроки с самым ранним будущим временем начала.
  const nextStart = lessons
    .filter(l => minutes(l.start) > now)
    .reduce((earliest, l) => {
      const start = minutes(l.start);
      return earliest === null || start < earliest ? start : earliest;
    }, null);

  const nextLessons = nextStart === null
    ? []
    : lessons.filter(l => minutes(l.start) === nextStart);

  const current = currentLessons[0] || null;
  const next = nextLessons[0] || null;

  const family = config.widgetFamily;
  const isSmall = family === "small";
  const isLarge = family === "large";

  // HEADER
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
    const shown = current ? currentLessons : nextLessons;
    const isCurrent = Boolean(current);

    let percent = 0;
    let remainingTime = 0;

    if (isCurrent) {
      // Для пересекающихся уроков используем общий интервал:
      // начало — самое раннее, конец — самое позднее.
      const start = Math.min(...currentLessons.map(l => minutes(l.start)));
      const end = Math.max(...currentLessons.map(l => minutes(l.end)));

      percent = Math.max(
        0,
        Math.min(100, ((now - start) / (end - start)) * 100)
      );

      remainingTime = Math.max(0, Math.ceil(end - now));
    }

    mainCard(shown, isCurrent, percent, remainingTime);

    // UPCOMING LESSONS
    if (!isSmall) {
      const currentGroupEnd = isCurrent
        ? Math.max(...currentLessons.map(l => minutes(l.end)))
        : null;

      const upcoming = lessons.filter(l =>
        isCurrent
          ? minutes(l.start) >= currentGroupEnd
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
    "Проверь Supabase и архив недели " + WEEK_START,
    8,
    C.muted
  );
}

Script.setWidget(widget);
Script.complete();
