// Fechas de calendario en hora de Madrid.
//
// Vercel trabaja en UTC, así que "hoy" y "mañana" nunca se calculan con la zona
// del servidor. Dentro de la app las fechas de menú viajan como texto
// 'YYYY-MM-DD'; solo se convierten a Date al hablar con la base de datos.

export const ZONA = "Europe/Madrid";

const formatoYmd = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const formatoHora = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONA,
  hour: "2-digit",
  hourCycle: "h23",
});

/** Fecha de hoy en Madrid, 'YYYY-MM-DD'. */
export function hoyMadrid(ahora: Date = new Date()): string {
  return formatoYmd.format(ahora);
}

/** Hora (0-23) en Madrid. */
export function horaMadrid(ahora: Date = new Date()): number {
  return Number(formatoHora.format(ahora));
}

export function esFechaValida(ymd: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const d = new Date(`${ymd}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === ymd;
}

/** Suma (o resta) días a una fecha 'YYYY-MM-DD'. */
export function sumarDias(ymd: string, dias: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Día ISO de la semana: 1 = lunes … 7 = domingo. */
export function diaIso(ymd: string): number {
  const d = new Date(`${ymd}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export function lunesDeSemana(ymd: string): string {
  return sumarDias(ymd, 1 - diaIso(ymd));
}

export function domingoDeSemana(ymd: string): string {
  return sumarDias(ymd, 7 - diaIso(ymd));
}

/** Para Prisma: una columna DATE se lee y escribe como medianoche UTC. */
export function aFechaDb(ymd: string): Date {
  return new Date(`${ymd}T00:00:00.000Z`);
}

export function deFechaDb(d: Date): string {
  return d.toISOString().slice(0, 10);
}

const formatoLargo = new Intl.DateTimeFormat("es-ES", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});

const formatoCorto = new Intl.DateTimeFormat("es-ES", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
});

const formatoDiaSemana = new Intl.DateTimeFormat("es-ES", {
  timeZone: "UTC",
  weekday: "short",
});

/** "jueves, 26 de noviembre" */
export function fechaLarga(ymd: string): string {
  return formatoLargo.format(aFechaDb(ymd));
}

/** "26 de noviembre" */
export function fechaCorta(ymd: string): string {
  return formatoCorto.format(aFechaDb(ymd));
}

/** "jue" */
export function diaCorto(ymd: string): string {
  return formatoDiaSemana.format(aFechaDb(ymd)).replace(".", "");
}

/** "Semana del 23 al 29 de noviembre" */
export function tituloSemana(lunes: string): string {
  const domingo = sumarDias(lunes, 6);
  const [, mesL, diaL] = lunes.split("-");
  const [, mesD] = domingo.split("-");
  if (mesL === mesD) {
    return `Semana del ${Number(diaL)} al ${fechaCorta(domingo)}`;
  }
  return `Semana del ${fechaCorta(lunes)} al ${fechaCorta(domingo)}`;
}
