import { Fragment, type ReactNode } from "react"

export function PageHeader({
  breadcrumb,
  title,
  subtitle,
  action,
  onBreadcrumbClick,
}: {
  breadcrumb: string[]
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  onBreadcrumbClick?: (index: number) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Ruta de navegación">
        <ol className="flex flex-wrap items-center gap-2 text-sm">
          {breadcrumb.map((item, i) => {
            const last = i === breadcrumb.length - 1
            return (
              <Fragment key={item}>
                <li>
                  {onBreadcrumbClick && !last ? (
                    <button
                      type="button"
                      onClick={() => onBreadcrumbClick(i)}
                      className="text-zinc-400 transition-colors hover:text-white"
                    >
                      {item}
                    </button>
                  ) : (
                    <span className={last ? "font-medium text-zinc-100" : "text-zinc-400"}>{item}</span>
                  )}
                </li>
                {!last && (
                  <li aria-hidden="true" className="text-zinc-600">
                    /
                  </li>
                )}
              </Fragment>
            )
          })}
        </ol>
      </nav>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-balance text-3xl font-bold tracking-tight text-white md:text-4xl">{title}</h1>
          {subtitle && <p className="text-pretty text-sm text-zinc-400 md:text-base">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  )
}
