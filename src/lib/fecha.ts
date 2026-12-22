/** Hoy en Argentina como YYYY-MM-DD (en-CA da ese formato). */
export const hoyAR = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
