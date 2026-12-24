export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
    return true
  } catch {
    return false
  }
}

export const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/** "America/Argentina/Buenos_Aires" → "Buenos Aires" */
export const cityOf = (id: string) => id.split('/').at(-1)!.replaceAll('_', ' ')

/** Such as "GMT+4", which changes with daylight saving. */
function offsetOf(id: string, now: Date): string {
  return (
    new Intl.DateTimeFormat('en', { timeZone: id, timeZoneName: 'shortOffset' })
      .formatToParts(now)
      .find((p) => p.type === 'timeZoneName')?.value ?? ''
  )
}

export interface TimeZoneGroup {
  region: string
  options: { id: string; label: string }[]
}

/** Every time zone the browser knows, by region and then city. Always includes `selected`. */
export function listTimeZones(now: Date, selected: string | null): TimeZoneGroup[] {
  const ids = new Set([...Intl.supportedValuesOf('timeZone'), 'UTC', ...(selected ? [selected] : [])])
  const groups = Map.groupBy(ids, (id) => (id.includes('/') ? id.split('/')[0]! : 'Other'))
  return [...groups]
    .map(([region, zones]) => ({
      region,
      options: zones
        .map((id) => ({ id, label: `${cityOf(id)} (${offsetOf(id, now)})` }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    }))
    .sort((a, b) => Number(a.region === 'Other') - Number(b.region === 'Other') || a.region.localeCompare(b.region))
}
