import { useState } from 'react'
import type { PersonalPullComparison } from '../api'
import { ChartIcon } from '../icons'
import { dateLabel, fightDuration, numberLabel, reportUrl, signedLabel } from '../formatters'
import type { PullOption } from '../types'
import { Alert, EmptyPanel, LoadingPanel } from './Feedback'

interface PullComparisonViewProps {
  current: PullOption
  references: PullOption[]
  comparison: PersonalPullComparison | null
  loading: boolean
  error: string
  onCompare: (reference: PullOption) => void
  onTopLogs: () => void
  onBrowse: () => void
}

export function PullComparisonView({
  current,
  references,
  comparison,
  loading,
  error,
  onCompare,
  onTopLogs,
  onBrowse,
}: PullComparisonViewProps) {
  const [referenceKey, setReferenceKey] = useState('')
  const selectedReference = references.find((pull) => pullKey(pull) === referenceKey)

  return (
    <>
      <section className="pull-compare-picker">
        <div className="comparison-start-icon"><ChartIcon /></div>
        <div className="eyebrow">PERSONAL PROGRESS</div>
        <h2>Compare this pull to one of yours</h2>
        <p>Use pulls from the same boss and difficulty to see what changed between attempts.</p>
        <div className="pull-compare-current">
          <strong>Current pull</strong>
          <span>{current.fight.name} · {dateLabel(current.report.startTime)} · {fightDuration(current.fight)} · {current.fight.kill ? 'Kill' : 'Wipe'}</span>
          <small>{current.report.title || 'Untitled raid night'} · log {current.report.code.slice(0, 6)}</small>
          <a href={reportUrl(current.report.code, current.fight.id)} target="_blank" rel="noreferrer">Open log ↗</a>
        </div>
        {references.length ? (
          <div className="pull-compare-select">
            <label htmlFor="reference-pull">Compare against</label>
            <select
              id="reference-pull"
              value={referenceKey}
              onChange={(event) => setReferenceKey(event.target.value)}
            >
              <option value="">Choose an earlier pull</option>
              {references.map((pull) => (
                <option value={pullKey(pull)} key={pullKey(pull)}>
                  {referenceLabel(pull)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="primary-button"
              disabled={!selectedReference || loading}
              onClick={() => selectedReference && onCompare(selectedReference)}
            >
              {loading ? <span className="small-spinner" /> : <ChartIcon />}
              {loading ? 'Comparing pulls' : 'Compare my pulls'}
            </button>
          </div>
        ) : (
          <EmptyPanel
            title="No earlier matching pull found"
            detail="There are no other recent pulls for this boss and difficulty in the reports currently loaded."
          />
        )}
        {error && <Alert>{error}</Alert>}
        <div className="comparison-start-actions">
          <button type="button" className="secondary-button" onClick={onTopLogs}>Compare against top logs</button>
          <button type="button" className="secondary-button" onClick={onBrowse}>Back to raid nights</button>
        </div>
      </section>

      {loading && <LoadingPanel label="Comparing your pulls…" />}
      {comparison && <PullComparisonResults comparison={comparison} />}
    </>
  )
}

function PullComparisonResults({ comparison }: { comparison: PersonalPullComparison }) {
  return (
    <>
      <section className="pull-compare-summary">
        <MetricCard
          label="Damage per second"
          current={numberLabel(comparison.current.summary.damageDone.perSecond)}
          previous={numberLabel(comparison.reference.summary.damageDone.perSecond)}
          delta={comparison.delta.damagePerSecond}
          unit="DPS"
          higherIsBetter
        />
        <MetricCard
          label="Damage taken per second"
          current={numberLabel(comparison.current.summary.damageTaken.perSecond)}
          previous={numberLabel(comparison.reference.summary.damageTaken.perSecond)}
          delta={comparison.delta.damageTakenPerSecond}
          unit="/ sec"
        />
        <MetricCard
          label="Casts per minute"
          current={comparison.current.summary.casts.perMinute.toFixed(1)}
          previous={comparison.reference.summary.casts.perMinute.toFixed(1)}
          delta={comparison.delta.castsPerMinute}
          unit="CPM"
          neutral
        />
      </section>

      <div className="pull-compare-fights">
        <FightSummary label="Current" report={comparison.current.report} fight={comparison.current.fight} />
        <FightSummary label="Earlier pull" report={comparison.reference.report} fight={comparison.reference.fight} />
      </div>

      <section className="section-block">
        <div className="section-heading">
          <div><div className="eyebrow">PULL-TO-PULL</div><h2>Ability changes</h2></div>
          <span className="section-count">{comparison.abilities.length} ABILITIES</span>
        </div>
        <div className="table-wrap">
          <table className="ability-table pull-compare-table">
            <thead>
              <tr><th>Ability</th><th>Current DPS</th><th>Earlier DPS</th><th>Δ DPS</th><th>Current CPM</th><th>Earlier CPM</th><th>Δ share</th></tr>
            </thead>
            <tbody>
              {comparison.abilities.map((ability) => (
                <tr key={ability.id}>
                  <td><span className="ability-dot" />{ability.name}</td>
                  <td>{numberLabel(ability.current.damagePerSecond)}</td>
                  <td className="muted-cell">{numberLabel(ability.reference.damagePerSecond)}</td>
                  <td className={ability.delta.damagePerSecond >= 0 ? 'positive-cell' : 'negative-cell'}>
                    {signedLabel(ability.delta.damagePerSecond)}
                  </td>
                  <td>{ability.current.castsPerMinute.toFixed(1)}</td>
                  <td className="muted-cell">{ability.reference.castsPerMinute.toFixed(1)}</td>
                  <td className={ability.delta.damageSharePercentagePoints >= 0 ? 'positive-cell' : 'negative-cell'}>
                    {signedLabel(ability.delta.damageSharePercentagePoints)} pp
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!comparison.abilities.length && <div className="table-empty">No ability breakdown was returned for these pulls.</div>}
        </div>
        <p className="data-note">Rates are normalized by fight duration. A positive damage-taken change means more damage taken; casts and damage share need encounter context.</p>
      </section>
    </>
  )
}

function FightSummary({
  label,
  report,
  fight,
}: {
  label: string
  report: { code: string; title: string }
  fight: PersonalPullComparison['current']['fight']
}) {
  return (
    <article className="pull-compare-fight">
      <div>
        <span className="eyebrow">{label}</span>
        <strong>{report.title || 'Untitled raid night'}</strong>
        <small>{dateLabel(fight.startTime)} · {fightDuration(fight)}</small>
      </div>
      <span className={`fight-result${fight.kill ? ' killed' : ''}`}><span />{fight.kill ? 'KILL' : `${fight.fightPercentage?.toFixed(1) ?? '?'}%`}</span>
      <a href={reportUrl(report.code, fight.id)} target="_blank" rel="noreferrer">Open log ↗</a>
    </article>
  )
}

function MetricCard({
  label,
  current,
  previous,
  delta,
  unit,
  higherIsBetter = false,
  neutral = false,
}: {
  label: string
  current: string
  previous: string
  delta: number
  unit: string
  higherIsBetter?: boolean
  neutral?: boolean
}) {
  const favorable = higherIsBetter ? delta >= 0 : delta <= 0
  return (
    <div className="metric-card">
      <span className="metric-label">{label}</span>
      <div className="metric-value">{current}<small>{unit}</small></div>
      <div className="metric-foot">
        <span>Earlier {previous} {unit}</span>
        <b className={neutral ? '' : favorable ? 'positive-cell' : 'negative-cell'}>{signedLabel(delta)}</b>
      </div>
    </div>
  )
}

function pullKey(pull: PullOption) {
  return `${pull.report.code}:${pull.fight.id}`
}

function referenceLabel(pull: PullOption) {
  const result = pull.fight.kill ? 'Kill' : 'Wipe'
  return `${dateLabel(pull.report.startTime)} · ${pull.fight.name} · ${fightDuration(pull.fight)} · ${result} · log ${pull.report.code.slice(0, 6)}`
}
