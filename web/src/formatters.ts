import type { Fight } from './api'
import type { View } from './types'

const classNames: Record<number, string> = {
  1: 'Warrior',
  2: 'Paladin',
  3: 'Hunter',
  4: 'Rogue',
  5: 'Priest',
  6: 'Death Knight',
  7: 'Shaman',
  8: 'Mage',
  9: 'Warlock',
  10: 'Monk',
  11: 'Druid',
  12: 'Demon Hunter',
  13: 'Evoker',
}

export const classNameForId = (classID: number) =>
  classNames[classID] ?? `Class ${classID}`

export const dateLabel = (timestamp: number) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)

export const fightDuration = (fight: Fight) => {
  const seconds = Math.max(0, Math.round((fight.endTime - fight.startTime) / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export const numberLabel = (value: number) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)

export const signedLabel = (value: number) =>
  `${value > 0 ? '+' : ''}${new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value)}`

export const reportUrl = (code: string, fightID?: number) =>
  `https://www.warcraftlogs.com/reports/${encodeURIComponent(code)}${fightID === undefined ? '' : `#fight=${fightID}`}`

export function viewLabel(view: View) {
  if (view === 'attempts') return 'Encounter tracker'
  if (view === 'comparison') return 'Log comparison'
  return 'Overview'
}
