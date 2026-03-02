import React, { useMemo } from 'react'

export function formatLabel(label = '') {
  return label
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^./, c => c.toUpperCase())
}

export function ValueBlock({ value }) {
  if (value === null || value === undefined || value === '') {
    return <span className="text-slate-400 dark:text-slate-500">—</span>
  }

  if (typeof value === 'boolean') {
    return <span>{value ? 'Yes' : 'No'}</span>
  }

  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-slate-400 dark:text-slate-500">—</span>
    return (
      <ul className="space-y-1 list-disc list-inside">
        {value.map((item, idx) => (
          <li key={idx} className="text-xs">
            <ValueBlock value={item} />
          </li>
        ))}
      </ul>
    )
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value)
    if (!entries.length) return <span className="text-slate-400 dark:text-slate-500">—</span>
    return (
      <dl className="space-y-1 pl-3 border-l-2 border-slate-200 dark:border-slate-600">
        {entries.map(([key, val]) => (
          <div key={key} className="text-xs">
            <dt className="text-slate-500 dark:text-slate-400 font-medium inline">{formatLabel(key)}: </dt>
            <dd className="text-slate-700 dark:text-slate-300 inline">
              <ValueBlock value={val} />
            </dd>
          </div>
        ))}
      </dl>
    )
  }

  return <span className="text-slate-800 dark:text-slate-200">{value}</span>
}

export function extractMetadata(step) {
  if (!step || typeof step !== 'object' || Array.isArray(step)) return null
  const clone = { ...step }
  delete clone.event
  delete clone.timestamp
  delete clone.details
  delete clone.description
  delete clone.status
  delete clone.metadata
  if (!Object.keys(clone).length) return null
  return clone
}

export function DetailList({ title, data }) {
  const entries = useMemo(() => {
    if (!data || typeof data !== 'object') return []
    return Object.entries(data)
  }, [data])

  if (!entries.length) return null

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm">
      {title && <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-3">{title}</h4>}
      <dl className="space-y-2">
        {entries.map(([label, value]) => (
          <div key={label} className="flex flex-col sm:flex-row sm:gap-2">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400 sm:min-w-[120px]">{formatLabel(label)}</dt>
            <dd className="text-xs text-slate-700 dark:text-slate-300 flex-1">
              <ValueBlock value={value} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function TimelineList({ title = 'Timeline', timeline }) {
  if (!timeline) return null

  const rows = Array.isArray(timeline)
    ? timeline
    : Object.entries(timeline).map(([event, value]) => ({
        event,
        details:
          typeof value === 'object'
            ? value.details || value.description || value.status || ''
            : String(value),
        metadata: typeof value === 'object' ? value : null
      }))

  if (!rows.length) return null

  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm">
      <h4 className="text-sm font-semibold text-slate-800 dark:text-white mb-3">{title}</h4>
      <ol className="space-y-3 border-l-2 border-blue-200 dark:border-blue-800 pl-4">
        {rows.map((step, idx) => {
          const meta = step.metadata
            ? extractMetadata(step.metadata)
            : extractMetadata(step)

          return (
            <li key={idx} className="relative">
              <div className="absolute -left-[21px] top-1 w-3 h-3 rounded-full bg-blue-500 border-2 border-white dark:border-slate-800"></div>
              <p className="text-xs font-semibold text-slate-800 dark:text-white">
                {step.event || `Event ${idx + 1}`}
              </p>

              {step.timestamp && !Number.isNaN(new Date(step.timestamp).getTime()) && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  {new Date(step.timestamp).toLocaleString()}
                </span>
              )}

              {(step.details || step.description || step.status) && (
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  {step.details || step.description || step.status}
                </p>
              )}

              {meta && (
                <div className="mt-2 text-xs">
                  <ValueBlock value={meta} />
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export function hasDisplayValue(value) {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') return value.trim().length > 0
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'object') return Object.keys(value).length > 0
  return true
}

export function makeDetailSection(title, data) {
  if (!data || typeof data !== 'object') return null
  const entries = Object.entries(data).filter(([, value]) => hasDisplayValue(value))
  if (!entries.length) return null
  return { title, data: Object.fromEntries(entries) }
}

function toPlainObject(value) {
  if (!value || typeof value !== 'object') return null
  if (Array.isArray(value)) return null
  if (typeof value.toJSON === 'function') {
    return value.toJSON()
  }
  return { ...value }
}

export function mergeLogisticsSources(...sources) {
  let merged = null
  sources.forEach(source => {
    const plain = toPlainObject(source)
    if (!plain || !hasDisplayValue(plain)) return
    if (!merged) merged = {}
    Object.entries(plain).forEach(([key, val]) => {
      if (!hasDisplayValue(val)) return
      if (!hasDisplayValue(merged?.[key])) {
        merged[key] = val
      }
    })
  })
  return merged && hasDisplayValue(merged) ? merged : null
}

export function latestRequestLogistics(requests) {
  if (!Array.isArray(requests) || !requests.length) return null
  const sorted = [...requests].sort((a, b) => {
    const aTime = new Date(a?.confirmedAt || a?.requestedAt || 0).getTime()
    const bTime = new Date(b?.confirmedAt || b?.requestedAt || 0).getTime()
    return bTime - aTime
  })
  for (const entry of sorted) {
    const payload = toPlainObject(entry?.logistics)
    if (!payload || !hasDisplayValue(payload)) continue
    return {
      ...payload,
      requestId: entry?.requestId,
      requestStatus: entry?.status,
      requestedAt: entry?.requestedAt,
      confirmedAt: entry?.confirmedAt,
      recipientRole: entry?.recipientRole,
      initiatorRole: entry?.initiatorRole
    }
  }
  return null
}

export function extractLogisticsSnapshot(detail, fallback) {
  if (!detail && !fallback) return null
  const primary = toPlainObject(detail?.logistics)
  const requestLogistics = latestRequestLogistics(detail?.transferRequests)
  const fallbackPlain = toPlainObject(fallback)
  return mergeLogisticsSources(primary, requestLogistics, fallbackPlain)
}
