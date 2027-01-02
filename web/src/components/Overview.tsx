import { useMemo, useState } from 'react'
import type { Character, Fight, Report } from '../api'
import { BrandIcon, CalendarIcon, SwordsIcon, TrophyIcon } from '../icons'
import { dateLabel, fightDuration, reportUrl } from '../formatters'
import { EmptyPanel, LoadingPanel } from './Feedback'
import type { PullOption } from '../types'

interface OverviewProps {
  character: Character
  className: string
  reports: Report[]
  recordedFights: number
  kills: number
  onCompare: (code: string, fightID: number) => void
  onComparePull: (pull: PullOption) => void
  loading: boolean
}

export function Overview({
  character,
  className,
  reports,
  recordedFights,
  kills,
  onCompare,
  onComparePull,
  loading,
}: OverviewProps) {
  const [selectedBossID, setSelectedBossID] = useState('')
  const bosses = useMemo(() => {
    const uniqueBosses = new Map<number, string>()
    for (const report of reports) {
      for (const fight of report.fights) {
        if (fight.encounterID > 0) uniqueBosses.set(fight.encounterID, fight.name)
      }
    }
    return [...uniqueBosses.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [reports])
  const filteredReports = useMemo(
    () => reports.flatMap((report) => {
      const fights = report.fights
        .filter((fight) =>
          fight.encounterID > 0 &&
          (!selectedBossID || String(fight.encounterID) === selectedBossID)
        )
        .sort((a, b) => a.startTime - b.startTime)
      return fights.length ? [{ report, fights }] : []
    }),
    [reports, selectedBossID]
  )
  const selectedBossName = bosses.find(([id]) => String(id) === selectedBossID)?.[1]
  const filteredFightCount = filteredReports.reduce((total, item) => total + item.fights.length, 0)

  return (
    <>
      <section className="profile-card">
        <div className="profile-monogram">{character.name.slice(0, 1).toUpperCase()}</div>
        <div className="profile-main">
          <div className="profile-overline">CHARACTER PROFILE <span className="profile-divider" /> LEVEL {character.level}</div>
          <h2>{character.name}</h2>
          <p>{className} <span>·</span> {character.server.name}, {character.server.region.name}</p>
          <div className="guild-tags">
            {character.guilds.length
              ? character.guilds.slice(0, 3).map((guild) => <span key={guild.name}>{guild.name}</span>)
              : <span>No guild listed</span>}
          </div>
        </div>
        <div className="profile-emblem"><BrandIcon /></div>
      </section>

      <section className="stats-grid" aria-label="Recent activity">
        <StatCard label="Recent raid nights" value={reports.length} detail="Reports found" icon="calendar" />
        <StatCard label="Boss attempts" value={recordedFights} detail="Across recent reports" icon="swords" />
        <StatCard label="Boss kills" value={kills} detail="In recent reports" icon="trophy" accent />
      </section>

      <section className="section-block">
        <div className="section-heading">
          <div><div className="eyebrow">RECENT ACTIVITY</div><h2>Raid nights</h2></div>
          <div className="activity-filters">
            {bosses.length > 0 && (
              <label className="boss-filter">
                <span>Boss</span>
                <select
                  aria-label="Filter recent raid nights by boss"
                  value={selectedBossID}
                  onChange={(event) => setSelectedBossID(event.target.value)}
                >
                  <option value="">All bosses</option>
                  {bosses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
            )}
            <span className="section-count">
              {selectedBossID
                ? `${filteredFightCount} ${filteredFightCount === 1 ? 'FIGHT' : 'FIGHTS'}`
                : `${reports.length} REPORTS`}
            </span>
          </div>
        </div>
        {loading ? <LoadingPanel label="Loading recent reports…" /> : reports.length === 0 ? (
          <EmptyPanel title="No recent reports found" detail="This character may not have recent public Warcraft Logs reports." />
        ) : filteredReports.length === 0 ? (
          <EmptyPanel
            title={`No recent pulls for ${selectedBossName ?? 'this boss'}`}
            detail="Try another boss or choose All bosses to see the recent raid history."
          />
        ) : (
          <div className="report-list">
            {filteredReports.map(({ report, fights }) => (
              <ReportCard
                key={report.code}
                report={report}
                fights={fights}
                onCompare={onCompare}
                onComparePull={onComparePull}
              />
            ))}
          </div>
        )}
      </section>
    </>
  )
}

function StatCard({
  label,
  value,
  detail,
  icon,
  accent = false,
}: {
  label: string
  value: number
  detail: string
  icon: 'calendar' | 'swords' | 'trophy'
  accent?: boolean
}) {
  const iconElement = icon === 'calendar' ? <CalendarIcon /> : icon === 'swords' ? <SwordsIcon /> : <TrophyIcon />
  return (
    <div className={`stat-card${accent ? ' stat-accent' : ''}`}>
      <div className="stat-top"><span>{label}</span><span className="stat-icon">{iconElement}</span></div>
      <div className="stat-value">{value}<span className="stat-detail">{detail}</span></div>
    </div>
  )
}

function ReportCard({
  report,
  fights,
  onCompare,
  onComparePull,
}: {
  report: Report
  fights: Fight[]
  onCompare: (code: string, fightID: number) => void
  onComparePull: (pull: PullOption) => void
}) {
  return (
    <article className="report-card">
      <div className="report-head">
        <div className="report-date-mark"><CalendarIcon /></div>
        <div className="report-title"><h3>{report.title || 'Untitled raid night'}</h3><span>{dateLabel(report.startTime)}</span></div>
        <div className="report-meta">{fights.length} {fights.length === 1 ? 'fight' : 'fights'}</div>
        <a className="external-link" href={reportUrl(report.code)} target="_blank" rel="noreferrer" aria-label={`Open ${report.title} on Warcraft Logs`}>↗</a>
      </div>
      <div className="fight-list">
        {fights.length ? fights.map((fight) => (
          <div className="fight-row" key={fight.id}>
            <span className={`fight-result${fight.kill ? ' killed' : ''}`}><span />{fight.kill ? 'KILL' : 'WIPE'}</span>
            <span className="fight-name">{fight.name}</span>
            <span className="fight-duration">{fightDuration(fight)}</span>
            {typeof fight.fightPercentage === 'number' && fight.fightPercentage > 0 && (
              <span className="fight-progress">{fight.fightPercentage.toFixed(1)}%</span>
            )}
            <a
              className="text-action fight-view-link"
              href={reportUrl(report.code, fight.id)}
              target="_blank"
              rel="noreferrer"
              aria-label={`View ${fight.name} log on Warcraft Logs`}
            >
              View log <span>↗</span>
            </a>
            <div className="fight-actions">
              <button
                className="text-action"
                title="Compare this fight with top-ranked logs"
                onClick={() => onCompare(report.code, fight.id)}
              >
                Top logs <span>→</span>
              </button>
              <button
                className="text-action"
                title="Compare this fight with one of your other pulls"
                onClick={() => onComparePull({
                  report: {
                    code: report.code,
                    title: report.title,
                    startTime: report.startTime,
                    endTime: report.endTime,
                  },
                  fight,
                })}
              >
                My pulls <span>↔</span>
              </button>
            </div>
          </div>
        )) : <div className="no-fights">No boss encounters in this report.</div>}
      </div>
    </article>
  )
}
