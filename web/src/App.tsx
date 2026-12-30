import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { api, type Attempt, type Character, type Comparison, type PersonalPullComparison, type RaidCatalog, type Report } from './api'
import { AttemptsView } from './components/AttemptsView'
import { ComparisonView } from './components/ComparisonView'
import { Alert } from './components/Feedback'
import { DashboardShell } from './components/DashboardShell'
import { Overview } from './components/Overview'
import { PullComparisonView } from './components/PullComparisonView'
import { WelcomeCard } from './components/WelcomeCard'
import { classNameForId, viewLabel } from './formatters'
import type { PullOption, SearchForm, Theme, View } from './types'

function App() {
  const [theme, setTheme] = useState<Theme>(() =>
    localStorage.getItem('wcl-dashboard-theme') === 'dark' ? 'dark' : 'light'
  )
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
  const [comparisonMode, setComparisonMode] = useState<'ranked' | 'personal'>('ranked')
  const [personalPull, setPersonalPull] = useState<PullOption | null>(null)
  const [personalComparison, setPersonalComparison] = useState<PersonalPullComparison | null>(null)
  const [personalComparisonError, setPersonalComparisonError] = useState('')
  const [loadingPersonalComparison, setLoadingPersonalComparison] = useState(false)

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
  const pullOptions = useMemo<PullOption[]>(() => {
    const reportPulls = reports.flatMap((report) =>
      report.fights
        .filter((fight) => fight.encounterID > 0)
        .map((fight) => ({
          report: {
            code: report.code,
            title: report.title,
            startTime: report.startTime,
            endTime: report.endTime,
          },
          fight,
        }))
    )
    const attemptPulls = attempts.map((attempt) => ({
      report: attempt.report,
      fight: attempt.fight,
    }))
    const uniquePulls = new Map<string, PullOption>()
    for (const pull of [...reportPulls, ...attemptPulls]) {
      uniquePulls.set(`${pull.report.code}:${pull.fight.id}`, pull)
    }
    return [...uniquePulls.values()].sort(
      (a, b) =>
        b.report.startTime - a.report.startTime ||
        b.fight.startTime - a.fight.startTime
    )
  }, [reports, attempts])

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
    setComparisonMode('ranked')
    setPersonalPull(null)
    setPersonalComparison(null)
    setPersonalComparisonError('')

    try {
      const [profile, recentReports] = await Promise.all([
        api.character(search.name, search.server, search.region),
        api.recentReports(search.name, search.server, search.region),
      ])
      if (!profile) {
        setCharacter(null)
        setReports([])
        setCharacterError('We could not find that character. Check the character name and realm.')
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
    setComparisonMode('ranked')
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

  function beginPersonalComparison(pull: PullOption) {
    setPersonalPull(pull)
    setPersonalComparison(null)
    setPersonalComparisonError('')
    setComparisonMode('personal')
    setView('comparison')
  }

  async function comparePersonalPulls(reference: PullOption) {
    if (!character || !personalPull) return
    setLoadingPersonalComparison(true)
    setPersonalComparison(null)
    setPersonalComparisonError('')
    try {
      setPersonalComparison(await api.comparePulls(
        personalPull.report.code,
        personalPull.fight.id,
        reference.report.code,
        reference.fight.id,
        character.name,
        form.server
      ))
    } catch (error) {
      setPersonalComparisonError(
        error instanceof Error ? error.message : 'Could not compare these pulls.'
      )
    } finally {
      setLoadingPersonalComparison(false)
    }
  }

  const className = character ? classNameForId(character.classID) : ''
  const recentBossFights = reports.flatMap((report) =>
    report.fights.filter((fight) => fight.encounterID > 0)
  )
  const recordedFights = recentBossFights.length
  const kills = recentBossFights.filter((fight) => fight.kill).length

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('wcl-dashboard-theme', nextTheme)
    setTheme(nextTheme)
  }

  return (
    <DashboardShell
      view={view}
      onViewChange={setView}
      form={form}
      onFormChange={setForm}
      onSearch={searchCharacter}
      loadingCharacter={loadingCharacter}
      raidCatalog={raidCatalog}
      raidError={raidError}
      theme={theme}
      onThemeToggle={toggleTheme}
    >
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
          comparisonMode === 'personal' && personalPull ? (
            <PullComparisonView
              key={`${personalPull.report.code}:${personalPull.fight.id}`}
              current={personalPull}
              references={pullOptions.filter((pull) =>
                pull.fight.id !== personalPull.fight.id ||
                pull.report.code !== personalPull.report.code
              ).filter((pull) =>
                pull.fight.encounterID === personalPull.fight.encounterID &&
                pull.fight.difficulty === personalPull.fight.difficulty &&
                (pull.report.startTime < personalPull.report.startTime ||
                  (pull.report.code === personalPull.report.code &&
                    pull.fight.startTime < personalPull.fight.startTime))
              )}
              comparison={personalComparison}
              loading={loadingPersonalComparison}
              error={personalComparisonError}
              onCompare={comparePersonalPulls}
              onTopLogs={() => void compareFight(personalPull.report.code, personalPull.fight.id)}
              onBrowse={() => setView('overview')}
            />
          ) : (
            <ComparisonView
              comparison={comparison}
              loading={loadingComparison}
              error={comparisonError}
              hasCharacter={Boolean(character)}
              onBrowse={() => setView('overview')}
              onAttempts={() => setView('attempts')}
              onFindCharacter={() => document.querySelector<HTMLInputElement>('.search-form input')?.focus()}
            />
          )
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
            onComparePull={beginPersonalComparison}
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
            onComparePull={(pull) => beginPersonalComparison(pull)}
          />
        )}

        <footer className="page-footer">
          <span>Data provided by Warcraft Logs</span>
          <span>Built for the next pull <span aria-hidden="true">↗</span></span>
        </footer>
      </div>
    </DashboardShell>
  )
}

export default App
