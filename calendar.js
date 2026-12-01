/* Una sorpresa por fecha, del 1 al 24 de diciembre (hora de Perú). */
globalThis.CalendarSchedule = (() => {
  const year = 2026;
  const timeZone = 'America/Lima';
  const formatter = new Intl.DateTimeFormat('en', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  });
  function status(day, now = new Date()) {
    if (!Number.isInteger(day) || day < 1 || day > 24) throw new RangeError('Día inválido');
    const parts = Object.fromEntries(formatter.formatToParts(now).map(p => [p.type, p.value]));
    const today = Number(parts.year) * 10000 + Number(parts.month) * 100 + Number(parts.day);
    const target = year * 10000 + 1200 + day;
    return today === target ? 'today' : today < target ? 'future' : 'past';
  }
  return Object.freeze({ year, timeZone, status });
})();
