import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { api, type Attempt, type Character, type Comparison, type Fight, type Raid, type RaidCatalog, type Report } from './api'

type View = 'overview' | 'attempts' | 'comparison'
type SearchForm = { name: string; server: string; region: string }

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

const dateLabel = (timestamp: number) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)

const fightDuration = (fight: Fight) => {
  const seconds = Math.max(0, Math.round((fight.endTime - fight.startTime) / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

const numberLabel = (value: number) =>
  new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)

const signedLabel = (value: number) =>
  `${value > 0 ? '+' : ''}${new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value)}`

const reportUrl = (code: string, fightID?: number) =>
  `https://www.warcraftlogs.com/reports/${encodeURIComponent(code)}${fightID === undefined ? '' : `#fight=${fightID}`}`

function App() {
  const [form, setForm] = useState<SearchForm>({ name: '', server: '', region: 'US' })
  const [character, setCharacter] = useState<Character | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [loadingCharacter, setLoadingCharacter] = useState(false)
  const [characterError, setCharacterError] = useState('')
  const [view, setView] = useState<View>('overview')
  const [raidCatalog, setRaidCatalog] = useState<RaidCatalog | null>(null)
  const [raidError, setRaidError] = useState('')
  const [raidID, setRaidID] = useState('')
  const [encounterID, setEncounterID] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [attemptsError, setAttemptsError] = useState('')
  const [loadingAttempts, setLoadingAttempts] = useState(false)
  const [comparison, setComparison] = useState<Comparison | null>(null)
  const [comparisonError, setComparisonError] = useState('')
  const [loadingComparison, setLoadingComparison] = useState(false)

  useEffect(() => {
    api.latestRaids()
      .then(setRaidCatalog)
      .catch((error: unknown) => setRaidError(error instanceof Error ? error.message : 'Could not load raid data'))
  }, [])

  const availableRaids = raidCatalog?.zones ?? []
  const selectedRaid = useMemo(
    () => availableRaids.find((item) => String(item.id) === raidID),
    [availableRaids, raidID]
  )
  const selectedEncounter = useMemo(
    () => selectedRaid?.encounters.find((encounter) => String(encounter.id) === encounterID),
    [selectedRaid, encounterID]
  )

  async function searchCharacter(
    event?: FormEvent<HTMLFormElement>,
    searchOverride?: SearchForm
  ) {
    event?.preventDefault()
    const searchValues = searchOverride ?? form
    const name = searchValues.name.trim()
    const server = searchValues.server.trim()
    if (!name || !server) {
      setCharacterError('Enter a character name and realm to search.')
      return
    }

    const search = { name, server, region: searchValues.region }
    setForm(search)
    setLoadingCharacter(true)
    setCharacterError('')
    setCharacter(null)
    setReports([])
    setAttempts([])
    setAttemptsError('')
    setView('overview')
    setComparison(null)
    setComparisonError('')

    try {
      const [profile, recentReports] = await Promise.all([
        api.character(search.name, search.server, search.region),
        api.recentReports(search.name, search.server, search.region),
      ])
      if (!profile) {
        setCharacter(null)
        setReports([])
        setCharacterError('We could not find that character. Check the character name and realm slug.')
        return
      }
      setCharacter(profile)
      setReports(recentReports)
      setAttempts([])
      setView('overview')
    } catch (error) {
      setCharacter(null)
      setReports([])
      setCharacterError(error instanceof Error ? error.message : 'Character lookup failed.')
    } finally {
      setLoadingCharacter(false)
    }
  }

  async function loadAttempts(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!character || !selectedEncounter || !difficulty) return
    setLoadingAttempts(true)
    setAttemptsError('')
    setAttempts([])
    try {
      const result = await api.encounterAttempts(
        character.name,
        form.server,
        form.region,
        selectedEncounter.id,
        Number(difficulty)
      )
      setAttempts(result.attempts)
    } catch (error) {
      setAttemptsError(error instanceof Error ? error.message : 'Could not load attempts.')
    } finally {
      setLoadingAttempts(false)
    }
  }

  async function compareFight(reportCode: string, fightID: number) {
    if (!character) return
    setView('comparison')
    setLoadingComparison(true)
    setComparison(null)
    setComparisonError('')
    try {
      setComparison(await api.compare(reportCode, fightID, character.name, form.server))
    } catch (error) {
      setComparisonError(error instanceof Error ? error.message : 'Could not compare this fight.')
    } finally {
      setLoadingComparison(false)
    }
  }

  const className = character ? classNames[character.classID] ?? `Class ${character.classID}` : ''
  const recentBossFights = reports.flatMap((report) =>
    report.fights.filter((fight) => fight.encounterID > 0)
  )
  const recordedFights = recentBossFights.length
  const kills = recentBossFights.filter((fight) => fight.kill).length

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setView('overview') }}>
          <span className="brand-mark"><BrandIcon /></span>
          <span className="brand-name">raidboard<span>.</span></span>
        </a>
        <div className="side-label">Workspace</div>
        <nav className="side-nav" aria-label="Dashboard sections">
          <NavButton active={view === 'overview'} onClick={() => setView('overview')} icon="grid">
            Overview
          </NavButton>
          <NavButton active={view === 'attempts'} onClick={() => setView('attempts')} icon="target">
            Encounter tracker
          </NavButton>
          <NavButton active={view === 'comparison'} onClick={() => setView('comparison')} icon="chart">
            Log comparison
          </NavButton>
        </nav>
        <div className="sidebar-bottom">
          <span className={`live-dot${raidError ? ' offline' : ''}`} />
          <div>
            <strong>Warcraft Logs</strong>
            <span>{raidCatalog ? 'API connected' : raidError ? 'Connection issue' : 'Connecting…'}</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Raidboard</span><b>/</b><strong>{viewLabel(view)}</strong></div>
          <form className="search-form" onSubmit={searchCharacter}>
            <label className="search-field">
              <span className="sr-only">Character name</span>
              <input
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Character"
                autoComplete="off"
              />
            </label>
            <span className="search-divider" />
            <label className="search-field realm-field">
              <span className="sr-only">Realm slug</span>
              <input
                value={form.server}
                onChange={(event) => setForm({ ...form, server: event.target.value })}
                placeholder="Realm slug"
                autoComplete="off"
              />
            </label>
            <label className="sr-only" htmlFor="region-select">Region</label>
            <select
              id="region-select"
              className="region-select"
              value={form.region}
              onChange={(event) => setForm({ ...form, region: event.target.value })}
            >
              <option value="US">US</option>
              <option value="EU">EU</option>
              <option value="KR">KR</option>
              <option value="TW">TW</option>
            </select>
            <button className="search-button" type="submit" aria-label="Find character" disabled={loadingCharacter}>
              {loadingCharacter ? <span className="small-spinner" /> : <SearchIcon />}
              <span className="search-button-text">{loadingCharacter ? 'Searching' : 'Find character'}</span>
            </button>
          </form>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">PLAYER PROGRESS</div>
              <h1>{view === 'overview' ? 'Character overview' : viewLabel(view)}</h1>
              <p>
                {view === 'comparison'
                  ? 'Review a fight against ranked Warcraft Logs performances.'
                  : view === 'attempts'
                    ? 'Follow boss attempts and compare a pull when you are ready.'
                    : 'Track the pulls, the progress, and the little wins along the way.'}
              </p>
            </div>
            {character && (
              <div className="current-character">
                <span className="avatar">{character.name.slice(0, 1).toUpperCase()}</span>
                <span><strong>{character.name}</strong><small>{character.server.name}</small></span>
              </div>
            )}
          </div>

          {characterError && <Alert>{characterError}</Alert>}

          {view === 'comparison' ? (
            <ComparisonView
              comparison={comparison}
              loading={loadingComparison}
              error={comparisonError}
              hasCharacter={Boolean(character)}
              onBrowse={() => setView('overview')}
              onAttempts={() => setView('attempts')}
              onFindCharacter={() => document.querySelector<HTMLInputElement>('.search-form input')?.focus()}
            />
          ) : !character ? (
            <WelcomeCard
              loading={loadingCharacter}
              onExample={() => void searchCharacter(undefined, {
                name: 'sueldh',
                server: 'stormrage',
                region: 'US',
              })}
            />
          ) : view === 'overview' ? (
            <Overview
              character={character}
              className={className}
              reports={reports}
              recordedFights={recordedFights}
              kills={kills}
              onCompare={compareFight}
              loading={loadingCharacter}
            />
          ) : (
            <AttemptsView
              character={character}
              raidCatalog={raidCatalog}
              raidError={raidError}
              raidID={raidID}
              setRaidID={(value) => {
                setRaidID(value)
                setEncounterID('')
                setDifficulty('')
                setAttempts([])
                setAttemptsError('')
              }}
              selectedRaid={selectedRaid}
              encounterID={encounterID}
              setEncounterID={(value) => {
                setEncounterID(value)
                setAttempts([])
                setAttemptsError('')
              }}
              difficulty={difficulty}
              setDifficulty={(value) => {
                setDifficulty(value)
                setAttempts([])
                setAttemptsError('')
              }}
              selectedEncounter={selectedEncounter}
              onSubmit={loadAttempts}
              attempts={attempts}
              attemptsError={attemptsError}
              loading={loadingAttempts}
              onCompare={compareFight}
            />
          )}

          <footer className="page-footer">
            <span>Data provided by Warcraft Logs</span>
            <span>Built for the next pull <span aria-hidden="true">↗</span></span>
          </footer>
        </div>
      </main>
    </div>
  )
}

function viewLabel(view: View) {
  if (view === 'attempts') return 'Encounter tracker'
  if (view === 'comparison') return 'Log comparison'
  return 'Overview'
}

function NavButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean
  onClick: () => void
  icon: 'grid' | 'target' | 'chart'
  children: string
}) {
  return (
    <button className={`nav-button${active ? ' active' : ''}`} onClick={onClick}>
      <span className="nav-icon" aria-hidden="true">
        {icon === 'grid' ? <GridIcon /> : icon === 'target' ? <TargetIcon /> : <ChartIcon />}
      </span>
      {children}
      {active && <span className="nav-active-dot" />}
    </button>
  )
}

function WelcomeCard({ loading, onExample }: { loading: boolean; onExample: () => void }) {
  return (
    <section className="welcome-card">
      <div className="welcome-copy">
        <div className="welcome-kicker"><span className="live-dot" /> YOUR RAID PROGRESS, AT A GLANCE</div>
        <h2>Every pull tells<br />part of the story.</h2>
        <p>Look up a character to bring their Warcraft Logs profile, recent raid nights, and boss attempts into one place.</p>
        <button className="primary-button" onClick={() => document.querySelector<HTMLInputElement>('.search-form input')?.focus()}>
          Find your character <span aria-hidden="true">↗</span>
        </button>
        <button className="example-button" onClick={onExample}>Search as <span>Sueldh · Stormrage</span></button>
      </div>
      <div className="welcome-art" aria-hidden="true">
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
        <div className="orb-core"><BrandIcon /></div>
        <span className="art-star star-one">✦</span>
        <span className="art-star star-two">✧</span>
        <span className="art-label label-one">LOGS <b>↗</b></span>
        <span className="art-label label-two">BOSS PULLS <b>↗</b></span>
      </div>
      {loading && <span className="welcome-loading"><span className="spinner" /> Connecting to Warcraft Logs…</span>}
    </section>
  )
}

function Overview({
  character,
  className,
  reports,
  recordedFights,
  kills,
  onCompare,
  loading,
}: {
  character: Character
  className: string
  reports: Report[]
  recordedFights: number
  kills: number
  onCompare: (code: string, fightID: number) => void
  loading: boolean
}) {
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
          <span className="section-count">{reports.length} REPORTS</span>
        </div>
        {loading ? <LoadingPanel label="Loading recent reports…" /> : reports.length === 0 ? (
          <EmptyPanel title="No recent reports found" detail="This character may not have recent public Warcraft Logs reports." />
        ) : (
          <div className="report-list">
            {reports.map((report) => (
              <ReportCard key={report.code} report={report} onCompare={onCompare} />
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
  return (
    <div className={`stat-card${accent ? ' stat-accent' : ''}`}>
      <div className="stat-top"><span>{label}</span><span className="stat-icon">{icon === 'calendar' ? <CalendarIcon /> : icon === 'swords' ? <SwordsIcon /> : <TrophyIcon />}</span></div>
      <div className="stat-value">{value}<span className="stat-detail">{detail}</span></div>
    </div>
  )
}

function ReportCard({ report, onCompare }: { report: Report; onCompare: (code: string, fightID: number) => void }) {
  const fights = report.fights
    .filter((fight) => fight.encounterID > 0)
    .sort((a, b) => a.startTime - b.startTime)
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
            <button
              className="text-action"
              title="Compare this fight with top-ranked logs"
              onClick={() => onCompare(report.code, fight.id)}
            >
              Compare <span>→</span>
            </button>
          </div>
        )) : <div className="no-fights">No boss encounters in this report.</div>}
      </div>
    </article>
  )
}

function AttemptsView({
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
}: {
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
}) {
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
                  <button className="text-action" onClick={() => onCompare(attempt.report.code, attempt.fight.id)}>Analyze pull <span>→</span></button>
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

function ComparisonView({
  comparison,
  loading,
  error,
  hasCharacter,
  onBrowse,
  onAttempts,
  onFindCharacter,
}: {
  comparison: Comparison | null
  loading: boolean
  error: string
  hasCharacter: boolean
  onBrowse: () => void
  onAttempts: () => void
  onFindCharacter: () => void
}) {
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

function LoadingPanel({ label, large = false }: { label: string; large?: boolean }) {
  return <div className={`loading-panel${large ? ' loading-large' : ''}`}><span className="spinner" />{label}</div>
}

function EmptyPanel({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-panel"><span className="empty-symbol"><GridIcon /></span><strong>{title}</strong><p>{detail}</p></div>
}

function Alert({ children }: { children: string }) {
  return <div className="alert" role="alert"><span>!</span>{children}</div>
}

function BrandIcon() {
  return <svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M20 3 35 11.5v17L20 37 5 28.5v-17L20 3Z" stroke="currentColor" strokeWidth="1.5" /><path d="m20 10 8.5 5v10L20 30l-8.5-5V15L20 10Z" stroke="currentColor" strokeWidth="1.5" /><path d="m20 15 4.2 2.5v5L20 25l-4.2-2.5v-5L20 15Z" fill="currentColor" /></svg>
}

function SearchIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="8.8" cy="8.8" r="5.6" stroke="currentColor" strokeWidth="1.7" /><path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
}

function GridIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3" y="3" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.5" /><rect x="11.5" y="3" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.5" /><rect x="3" y="11.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.5" /><rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.5" /></svg>
}

function TargetIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" /><circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.5" /><path d="m10 1.5 0 3M18.5 10h-3M10 18.5v-3M1.5 10h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
}

function ChartIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 16.5h14M4.5 14V9.5M9 14V4M13.5 14v-6M18 14V6.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function CalendarIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2" stroke="currentColor" strokeWidth="1.5" /><path d="M6.5 2.5v4M13.5 2.5v4M3 8h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
}

function SwordsIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 3 5.5 5.5m1-1L16 2l-1 5.5-5.5 1m-5-1L2 13l5.5-1L9 10.5m-2.5 1.5L3 15.5 4.5 17 8 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function TrophyIcon() {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M6 3h8v5a4 4 0 0 1-8 0V3ZM10 12v4m-3 1h6m-7-12H3v2a3 3 0 0 0 3 3m8-5h3v2a3 3 0 0 1-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

export default App
