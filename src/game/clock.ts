/** « 23:47 », from minutes counted since midnight. After the next midnight, the hours start again from 00:00. */
export function clockTime(minutes: number): string {
  const minute = minutes % (24 * 60)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`
}
