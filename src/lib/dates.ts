const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo"
});

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo"
});

const dayHeadingFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  timeZone: "America/Sao_Paulo",
  weekday: "long"
});

const dayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "America/Sao_Paulo",
  year: "numeric"
});

const inputFormatter = new Intl.DateTimeFormat("en-CA", {
  day: "2-digit",
  hour: "2-digit",
  hour12: false,
  hourCycle: "h23",
  minute: "2-digit",
  month: "2-digit",
  timeZone: "America/Sao_Paulo",
  year: "numeric"
});

export function formatDateTime(value: string) {
  return dateTimeFormatter.format(new Date(value));
}

export function formatTime(value: string) {
  return timeFormatter.format(new Date(value));
}

export function formatMatchDayHeading(value: string) {
  return dayHeadingFormatter.format(new Date(value));
}

export function getLocalDateKey(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = Object.fromEntries(
    dayKeyFormatter.formatToParts(date).map((part) => [part.type, part.value])
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function formatTimeUntil(value: string, now = new Date()) {
  const differenceInMinutes = Math.ceil(
    (new Date(value).getTime() - now.getTime()) / 60_000
  );

  if (differenceInMinutes <= 0) {
    return "Palpites encerrados";
  }

  if (differenceInMinutes < 60) {
    return `Fecha em ${differenceInMinutes} min`;
  }

  if (differenceInMinutes < 24 * 60) {
    return `Fecha em ${Math.ceil(differenceInMinutes / 60)} h`;
  }

  return formatDateTime(value);
}

export function toDatetimeLocalValue(value: string) {
  const date = new Date(value);
  const parts = Object.fromEntries(
    inputFormatter.formatToParts(date).map((part) => [part.type, part.value])
  );

  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function parseDatetimeLocal(value: string) {
  const date = new Date(`${value}:00-03:00`);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Data invalida.");
  }

  return date.toISOString();
}
