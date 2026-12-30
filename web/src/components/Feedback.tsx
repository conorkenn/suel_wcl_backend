import { GridIcon } from '../icons'

export function LoadingPanel({ label, large = false }: { label: string; large?: boolean }) {
  return <div className={`loading-panel${large ? ' loading-large' : ''}`}><span className="spinner" />{label}</div>
}

export function EmptyPanel({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-panel"><span className="empty-symbol"><GridIcon /></span><strong>{title}</strong><p>{detail}</p></div>
}

export function Alert({ children }: { children: string }) {
  return <div className="alert" role="alert"><span>!</span>{children}</div>
}
