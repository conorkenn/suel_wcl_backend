import type { Comparison } from '../api'
import { ChartIcon } from '../icons'
import { numberLabel, reportUrl, signedLabel } from '../formatters'
import { Alert, LoadingPanel } from './Feedback'

interface ComparisonViewProps {
  comparison: Comparison | null
  loading: boolean
  error: string
  hasCharacter: boolean
  onBrowse: () => void
  onAttempts: () => void
  onFindCharacter: () => void
}

export function ComparisonView({
  comparison,
  loading,
  error,
  hasCharacter,
  onBrowse,
  onAttempts,
  onFindCharacter,
}: ComparisonViewProps) {
  if (loading) return <LoadingPanel label="Comparing your pull to ranked logs…" large />
  if (error) {
    return (
      <div className="comparison-empty">
        <Alert>{error}</Alert>
        <div className="comparison-start-actions">
          <button className="secondary-button" onClick={onBrowse}>Back to raid nights</button>
          <button className="secondary-button" onClick={onAttempts}>Open encounter tracker</button>
        </div>
      </div>
    )
  }
  if (!comparison) {
    return (
      <section className="comparison-start">
        <div className="comparison-start-icon"><ChartIcon /></div>
        <div className="eyebrow">{hasCharacter ? 'PULL REVIEW' : 'GET STARTED'}</div>
        <h2>{hasCharacter ? 'No fight selected yet' : 'Start with your character'}</h2>
        <p>
          {hasCharacter
            ? 'Choose a fight from your recent raid nights or encounter attempts. Its comparison will appear here.'
            : 'Search for a character first. Then choose a fight from their recent raid nights or encounter attempts.'}
        </p>
        <div className="comparison-start-actions">
          {hasCharacter ? (
            <>
              <button className="primary-button" type="button" onClick={onBrowse}>Browse raid nights</button>
              <button className="secondary-button" type="button" onClick={onAttempts}>Find an encounter attempt</button>
            </>
          ) : (
            <button className="primary-button" type="button" onClick={onFindCharacter}>Find a character</button>
          )}
        </div>
        <div className="analysis-steps">
          <div><span>01</span><strong>Choose a pull</strong><small>Recent report or boss attempt</small></div>
          <div><span>02</span><strong>Run comparison</strong><small>Select Compare or Analyze pull</small></div>
          <div><span>03</span><strong>Review the gap</strong><small>Abilities, benchmarks, and talents</small></div>
        </div>
      </section>
    )
  }

  const { damageDone, damageTaken, casts } = comparison.summary
  return (
    <>
      <section className="comparison-hero">
        <div>
          <div className="eyebrow">PULL REVIEW <span className="profile-divider" /> {comparison.player.class} · {comparison.player.spec}</div>
          <h2>{comparison.fight.name}</h2>
          <p>{comparison.report.title} <span>·</span> {comparison.player.name} <span>·</span> {Math.round(comparison.fight.durationMs / 1000)} sec</p>
        </div>
        <a className="secondary-button" href={reportUrl(comparison.report.code, comparison.fight.id)} target="_blank" rel="noreferrer">Open source log ↗</a>
      </section>

      <section className="comparison-stats">
        <MetricCard label="Damage per second" value={numberLabel(damageDone.damagePerSecond)} unit="DPS" benchmark={numberLabel(damageDone.benchmarkMedian)} delta={damageDone.delta} positiveGood />
        <MetricCard label="Damage taken" value={numberLabel(damageTaken.damageTakenPerSecond)} unit="/ sec" benchmark={numberLabel(damageTaken.benchmarkMedian)} delta={damageTaken.delta} />
        <MetricCard label="Casts per minute" value={casts.perMinute.toFixed(1)} unit="CPM" benchmark={casts.benchmarkMedian.toFixed(1)} delta={casts.delta} positiveGood />
      </section>

      <section className="section-block">
        <div className="section-heading">
          <div><div className="eyebrow">ABILITY BREAKDOWN</div><h2>Where the gap shows up</h2></div>
          <span className="section-count">MEDIAN OF {comparison.benchmark.sampleSize} LOGS</span>
        </div>
        <div className="table-wrap">
          <table className="ability-table">
            <thead><tr><th>Ability</th><th>Your DPS</th><th>Top-log median</th><th>Difference</th><th>Casts / min</th><th>Damage share</th></tr></thead>
            <tbody>
              {comparison.abilities.map((ability) => (
                <tr key={ability.id}>
                  <td><span className="ability-dot" />{ability.name}</td>
                  <td>{numberLabel(ability.damageDone.damagePerSecond)}</td>
                  <td className="muted-cell">{numberLabel(ability.damageDone.benchmarkMedian)}</td>
                  <td className={ability.damageDone.delta >= 0 ? 'positive-cell' : 'negative-cell'}>{signedLabel(ability.damageDone.delta)}</td>
                  <td>{ability.casts.perMinute.toFixed(1)}</td>
                  <td>{ability.damageShare.percent.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!comparison.abilities.length && <div className="table-empty">No ability breakdown was returned for this pull.</div>}
        </div>
        <p className="data-note">Per-ability numbers are rates normalized by fight duration. Positive DPS differences mean more damage than the benchmark median.</p>
      </section>

      <section className="comparison-lower">
        <div className="talent-card">
          <div className="section-heading compact-heading"><div><div className="eyebrow">BUILD CHECK</div><h2>Common talents</h2></div><span className="tiny-count">{comparison.talentComparison.benchmarkSampleSize} LOGS</span></div>
          {comparison.talentComparison.available ? comparison.talentComparison.commonBenchmarkTalentsNotSelected.length ? (
            <ul className="talent-list">{comparison.talentComparison.commonBenchmarkTalentsNotSelected.map((talent) => (
              <li key={talent.id}><span className="talent-mark">+</span><span>{talent.name ?? `Talent ${talent.id}`}<small>{talent.pickRate.toFixed(0)}% of benchmark logs</small></span></li>
            ))}</ul>
          ) : <p className="muted-copy">Your selected talents align with the most common benchmark picks.</p> : (
            <p className="muted-copy">{comparison.talentComparison.reason ?? 'Talent data is not available for this comparison.'}</p>
          )}
          <p className="data-note">These are log observations, not talent recommendations.</p>
        </div>
        <div className="benchmark-card">
          <div className="section-heading compact-heading"><div><div className="eyebrow">REFERENCE LOGS</div><h2>Benchmark sample</h2></div><span className="tiny-count">{comparison.benchmark.sampleSize} LOGS</span></div>
          <div className="benchmark-list">
            {comparison.benchmark.topLogs.slice(0, 5).map((log) => (
              <a key={`${log.reportCode}-${log.fightID}`} href={reportUrl(log.reportCode, log.fightID)} target="_blank" rel="noreferrer">
                <span className="benchmark-medal">↗</span><span><strong>{log.name}</strong><small>{log.server}</small></span><span className="benchmark-value">{log.rankingDps ? `${numberLabel(log.rankingDps)} DPS` : 'View log'}</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

function MetricCard({
  label,
  value,
  unit,
  benchmark,
  delta,
  positiveGood = false,
}: {
  label: string
  value: string
  unit: string
  benchmark: string
  delta: number
  positiveGood?: boolean
}) {
  const favorable = positiveGood ? delta >= 0 : delta <= 0
  return (
    <div className="metric-card">
      <span className="metric-label">{label}</span>
      <div className="metric-value">{value}<small>{unit}</small></div>
      <div className="metric-foot"><span>Median {benchmark}</span><b className={favorable ? 'positive-cell' : 'negative-cell'}>{signedLabel(delta)}</b></div>
    </div>
  )
}
