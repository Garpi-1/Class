
// Class 12D — Scriptable widget
// Black / Monochrome design
// Расписание и статус загружаются напрямую из Supabase.

const SUPABASE_URL = "https://mcugdqnnxryusaxqfavi.supabase.co";
const SUPABASE_PUBLIC_KEY = "sb_publishable_vY4gST4pc6IKXOXbAYQhgA_a3Y6VYls";
const SITE_URL = "https://garpi-1.github.io/Class/";

const DATA_URL =
  SUPABASE_URL + "/rest/v1/class_schedule?select=schedule,status&id=eq.12d";

const widget = new ListWidget();
widget.backgroundColor = new Color("#000000");
widget.setPadding(10, 14, 10, 14);
widget.url = SITE_URL;
widget.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);

const C = {
  white: "#FFFFFF",
  muted: "#B8B8B8",
  dim: "#858585",
  accent: "#FFFFFF",
  panel: "#111111",
  line: "#353535",
  pill: "#262626",
  warning: "#F5B544"
};

function addText(parent, value, size, color, bold = false) {
  const t = parent.addText(String(value ?? ""));
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = new Color(color);
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.72;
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
  title.minimumScaleFactor = 0.68;

  r.addSpacer(5);

  if (lesson.room) {
    addText(r, lesson.room, compact ? 9 : 10, C.dim);
  }
}

function getNext(lessons, now) {
  return lessons.find(l => minutes(l.start) > now);
}

// Формат урока из Apps Script:
// [period, subject, room, teacher, start, end]
function convertLessons(rawLessons) {
  return (rawLessons || []).map(item => ({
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
    throw new Error("Облачное расписание не найдено");
  }

  const rowData = result[0];
  const schedule = rowData.schedule;
  const status = rowData.status || "ok";

  const dayKey = String(new Date().getDay());

  const lessons = convertLessons(schedule[dayKey] || []);

  const now = nowMinutes();

  const current = lessons.find(l => {
    const start = minutes(l.start);
    const end = minutes(l.end);
    return Number.isFinite(start) &&
      Number.isFinite(end) &&
      start <= now &&
      now < end;
  });

  const next = getNext(lessons, now);

  const family = config.widgetFamily;
  const isSmall = family === "small";
  const isLarge = family === "large";

  // Заголовок
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();

  addText(header, "CLASS 12D", 10, C.muted, true);
  header.addSpacer();

  addText(header, new Date().toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit"
  }), 12, C.white, true);

  widget.addSpacer(3);

  addText(widget, dateLabel(new Date()).toUpperCase(), 9, C.muted, true);

  // Предупреждение об изменениях
  if (status === "Имеются изменения") {
    widget.addSpacer(5);

    const warning = widget.addStack();
    warning.backgroundColor = new Color("#3A2A12");
    warning.cornerRadius = 8;
    warning.setPadding(5, 8, 5, 8);

    addText(warning, "ИМЕЮТСЯ ИЗМЕНЕНИЯ", 9, C.warning, true);
  }

  widget.addSpacer(5);

  if (!current && !next) {
    addText(
      widget,
      lessons.length ? "УРОКИ ЗАКОНЧИЛИСЬ" : "СЕГОДНЯ НЕТ УРОКОВ",
      11,
      C.accent,
      true
    );

    widget.addSpacer(4);

    addText(
      widget,
      lessons.length ? "Хорошего дня!" : "Расписание пустое",
      15,
      C.white,
      true
    );

  } else {
    // Во время урока показываем текущий урок, иначе — следующий.
    const shown = current || next;
    const isCurrent = Boolean(current);

    const card = widget.addStack();
    card.layoutVertically();
    card.backgroundColor = new Color(C.panel);
    card.cornerRadius = 14;
    card.setPadding(7, 9, 7, 9);
    card.borderWidth = 1;
    card.borderColor = new Color(isCurrent ? C.accent : "#4A4A4A");

    const tag = card.addStack();
    tag.layoutHorizontally();
    tag.centerAlignContent();

    addText(
      tag,
      isCurrent ? "ИДЁТ СЕЙЧАС" : "СЛЕДУЮЩИЙ УРОК",
      8,
      C.accent,
      true
    );

    card.addSpacer(3);

    const title = card.addText(
      `${shown.start} · ${subjectLabel(shown)}`
    );

    title.font = Font.boldSystemFont(isSmall ? 13 : 16);
    title.textColor = new Color(C.white);
    title.lineLimit = 1;
    title.minimumScaleFactor = 0.68;

    card.addSpacer(2);

    const meta = card.addStack();
    meta.layoutHorizontally();
    meta.centerAlignContent();

    addText(meta, roomLabel(shown), 9, C.accent, true);

    if (shown.teacher) {
      meta.addSpacer(5);
      addText(meta, "·", 9, C.dim);
      meta.addSpacer(5);
      addText(meta, shown.teacher, 9, C.muted);
    }

    // Процент прохождения текущего урока
    if (isCurrent) {
      const startMin = minutes(current.start);
      const endMin = minutes(current.end);

      const percent = Math.max(
        0,
        Math.min(100, ((now - startMin) / (endMin - startMin)) * 100)
      );

      card.addSpacer(5);

      const progressHeader = card.addStack();
      progressHeader.layoutHorizontally();
      progressHeader.centerAlignContent();

      addText(
        progressHeader,
        `${Math.floor(percent)}% урока`,
        9,
        C.white,
        true
      );

      progressHeader.addSpacer();

      addText(
        progressHeader,
        `${current.end} · осталось ${Math.max(0, Math.ceil(endMin - now))} мин.`,
        8,
        C.muted
      );

      card.addSpacer(3);

      // Полоса прогресса
      const barWidth = isSmall ? 112 : 245;
      const filledWidth = Math.max(1, barWidth * percent / 100);
      const restWidth = Math.max(1, barWidth - filledWidth);

      const bar = card.addStack();
      bar.layoutHorizontally();
      bar.size = new Size(barWidth, 5);
      bar.cornerRadius = 3;

      const filled = bar.addStack();
      filled.size = new Size(filledWidth, 5);
      filled.backgroundColor = new Color(C.accent);
      filled.cornerRadius = 3;

      const rest = bar.addStack();
      rest.size = new Size(restWidth, 5);
      rest.backgroundColor = new Color(C.line);
      rest.cornerRadius = 3;
    }

    // Следующие уроки
    if (!isSmall) {
      const remaining = lessons.filter(l =>
        isCurrent
          ? minutes(l.start) >= minutes(current.end)
          : minutes(l.start) > minutes(next.start)
      );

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

    addText(
      widget,
      "НАЖМИ, ЧТОБЫ ОТКРЫТЬ РАСПИСАНИЕ",
      8,
      C.dim,
      true
    );
  }

} catch (error) {
  addText(widget, "CLASS 12D", 10, C.muted, true);
  widget.addSpacer(6);

  addText(
    widget,
    "Не удалось загрузить расписание",
    12,
    C.white,
    true
  );

  widget.addSpacer(3);

  addText(
    widget,
    "Проверь подключение к Supabase.",
    9,
    C.muted
  );
}

Script.setWidget(widget);
Script.complete();
