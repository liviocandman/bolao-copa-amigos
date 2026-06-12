const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo"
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
