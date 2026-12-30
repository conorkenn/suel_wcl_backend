import type { Fight, Report } from './api'

export type View = 'overview' | 'attempts' | 'comparison'
export type SearchForm = { name: string; server: string; region: string }
export type Theme = 'light' | 'dark'

export interface PullOption {
  report: Pick<Report, 'code' | 'title' | 'startTime' | 'endTime'>
  fight: Fight
}
