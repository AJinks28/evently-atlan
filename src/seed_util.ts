export function addDays(d: Date, days: number, hours: number = 0) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  x.setHours(hours);
  return x;
}
