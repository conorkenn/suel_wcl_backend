import type { FormEvent, ReactNode } from 'react'
import type { RaidCatalog } from '../api'
import { viewLabel } from '../formatters'
import { BrandIcon, ChartIcon, GridIcon, MoonIcon, SearchIcon, SunIcon, TargetIcon } from '../icons'
import type { SearchForm, Theme, View } from '../types'

interface DashboardShellProps {
  view: View
  onViewChange: (view: View) => void
  form: SearchForm
  onFormChange: (form: SearchForm) => void
  onSearch: (event: FormEvent<HTMLFormElement>) => void
  loadingCharacter: boolean
  raidCatalog: RaidCatalog | null
  raidError: string
  theme: Theme
  onThemeToggle: () => void
  children: ReactNode
}

export function DashboardShell({
  view,
  onViewChange,
  form,
  onFormChange,
  onSearch,
  loadingCharacter,
  raidCatalog,
  raidError,
  theme,
  onThemeToggle,
  children,
}: DashboardShellProps) {
  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); onViewChange('overview') }}>
          <span className="brand-mark"><BrandIcon /></span>
          <span className="brand-name">raidboard<span>.</span></span>
        </a>
        <div className="side-label">Workspace</div>
        <nav className="side-nav" aria-label="Dashboard sections">
          <NavButton active={view === 'overview'} onClick={() => onViewChange('overview')} icon="grid">
            Overview
          </NavButton>
          <NavButton active={view === 'attempts'} onClick={() => onViewChange('attempts')} icon="target">
            Encounter tracker
          </NavButton>
          <NavButton active={view === 'comparison'} onClick={() => onViewChange('comparison')} icon="chart">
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
          <div className="topbar-actions">
            <form className="search-form" onSubmit={onSearch}>
              <label className="search-field">
                <span className="sr-only">Character name</span>
                <input
                  value={form.name}
                  onChange={(event) => onFormChange({ ...form, name: event.target.value })}
                  placeholder="Character"
                  autoComplete="off"
                />
              </label>
              <span className="search-divider" />
              <label className="search-field realm-field">
                <span className="sr-only">Realm</span>
                <input
                  value={form.server}
                  onChange={(event) => onFormChange({ ...form, server: event.target.value })}
                  placeholder="Realm"
                  autoComplete="off"
                />
              </label>
              <label className="sr-only" htmlFor="region-select">Region</label>
              <select
                id="region-select"
                className="region-select"
                value={form.region}
                onChange={(event) => onFormChange({ ...form, region: event.target.value })}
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
            <button
              className="theme-toggle"
              type="button"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-pressed={theme === 'dark'}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              onClick={onThemeToggle}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              <span className="theme-toggle-label">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </div>
        </header>
        {children}
      </main>
    </div>
  )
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
  const iconElement = icon === 'grid' ? <GridIcon /> : icon === 'target' ? <TargetIcon /> : <ChartIcon />
  return (
    <button className={`nav-button${active ? ' active' : ''}`} onClick={onClick}>
      <span className="nav-icon" aria-hidden="true">{iconElement}</span>
      {children}
      {active && <span className="nav-active-dot" />}
    </button>
  )
}
