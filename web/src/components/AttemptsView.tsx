import type { FormEvent } from 'react'
import type { Attempt, Character, Raid, RaidCatalog } from '../api'
import { SearchIcon, TargetIcon } from '../icons'
import { dateLabel, fightDuration, reportUrl } from '../formatters'
import { Alert, EmptyPanel, LoadingPanel } from './Feedback'
import type { PullOption } from '../types'

interface AttemptsViewProps {
  character: Character
  raidCatalog: RaidCatalog | null
  raidError: string
  raidID: string
  setRaidID: (value: string) => void
  selectedRaid: Raid | undefined
  encounterID: string
  setEncounterID: (value: string) => void
  difficulty: string
  setDifficulty: (value: string) => void
  selectedEncounter: { id: number; name: string } | undefined
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  attempts: Attempt[]
  attemptsError: string
  loading: boolean
  onCompare: (code: string, fightID: number) => void
  onComparePull: (pull: PullOption) => void
}

export function AttemptsView({
  character,
  raidCatalog,
  raidError,
  raidID,
  setRaidID,
  selectedRaid,
  encounterID,
  setEncounterID,
  difficulty,
  setDifficulty,
  selectedEncounter,
  onSubmit,
  attempts,
  attemptsError,
  loading,
  onCompare,
  onComparePull,
}: AttemptsViewProps) {
  return (
    <>
      <section className="tracker-intro">
        <div className="tracker-symbol"><TargetIcon /></div>
        <div><div className="eyebrow">SEASON TRACKER</div><h2>Follow a boss from first pull to kill.</h2><p>Choose a raid, boss, and difficulty to find this character’s recent attempts.</p></div>
      </section>
      <section className="filter-card">
        <div className="filter-card-heading"><div><span className="eyebrow">ENCOUNTER FILTER</span><h3>{selectedRaid?.name ?? 'Choose a raid'}</h3></div>{raidCatalog && <span className="expansion-tag">{raidCatalog.name}</span>}</div>
        {raidCatalog && <p className="catalog-note">Choose a raid and boss from Warcraft Logs’ latest expansion catalog.</p>}
        {raidError ? <Alert>{raidError}</Alert> : !raidCatalog ? <LoadingPanel label="Loading raid list…" /> : !raidCatalog.zones?.length ? <EmptyPanel title="No raids in the latest expansion catalog" detail="Warcraft Logs did not return any raid zones to choose from." /> : (
          <form className="encounter-form" onSubmit={onSubmit}>
            <label><span>Raid</span><select value={raidID} onChange={(event) => setRaidID(event.target.value)}>
              <option value="">Choose a raid</option>
              {raidCatalog.zones.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
            </select></label>
            <label><span>Boss</span><select value={encounterID} disabled={!selectedRaid} onChange={(event) => setEncounterID(event.target.value)}>
              <option value="">Choose a boss</option>
              {selectedRaid?.encounters.map((encounter) => <option value={encounter.id} key={encounter.id}>{encounter.name}</option>)}
            </select></label>
            <label><span>Difficulty</span><select value={difficulty} disabled={!selectedRaid} onChange={(event) => setDifficulty(event.target.value)}>
              <option value="">Choose difficulty</option>
              {selectedRaid?.difficulties.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
            </select></label>
            <button className="primary-button" type="submit" disabled={!selectedRaid || !selectedEncounter || !difficulty || loading}>
              {loading ? <span className="small-spinner" /> : <SearchIcon />}
              {loading ? 'Finding pulls' : 'Find attempts'}
            </button>
          </form>
        )}
      </section>
      {attemptsError && <Alert>{attemptsError}</Alert>}
      <section className="section-block attempts-block">
        <div className="section-heading">
          <div><div className="eyebrow">CHARACTER PULLS</div><h2>{selectedEncounter?.name ?? 'Encounter attempts'}</h2></div>
          {attempts.length > 0 && <span className="section-count">{attempts.length} ATTEMPTS</span>}
        </div>
        {loading ? <LoadingPanel label="Searching recent reports for this encounter…" /> : attempts.length ? (
          <div className="report-list">
            {attempts.map((attempt) => (
              <article className="attempt-card" key={`${attempt.report.code}-${attempt.fight.id}`}>
                <div className="attempt-date"><span>{dateLabel(attempt.report.startTime)}</span><a href={reportUrl(attempt.report.code, attempt.fight.id)} target="_blank" rel="noreferrer">View this pull ↗</a></div>
                <div className="attempt-details">
                  <span className={`fight-result${attempt.fight.kill ? ' killed' : ''}`}><span />{attempt.fight.kill ? 'KILL' : 'WIPE'}</span>
                  <strong>{attempt.fight.name}</strong>
                  <span className="fight-duration">{fightDuration(attempt.fight)}</span>
                  {typeof attempt.fight.fightPercentage === 'number' && <span className="fight-progress">{attempt.fight.fightPercentage.toFixed(1)}% remaining</span>}
                  <div className="attempt-actions">
                    <button className="text-action" onClick={() => onCompare(attempt.report.code, attempt.fight.id)}>Top logs <span>→</span></button>
                    <button className="text-action" onClick={() => onComparePull(attempt)}>My pulls <span>↔</span></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : attemptsError ? null : (
          <EmptyPanel title="Choose a raid, boss, and difficulty" detail={`Look up recent ${character.name} pulls for that encounter.`} />
        )}
      </section>
    </>
  )
}
