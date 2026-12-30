import { BrandIcon } from '../icons'

export function WelcomeCard({ loading, onExample }: { loading: boolean; onExample: () => void }) {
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
