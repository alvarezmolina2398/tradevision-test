import { useState, useRef, useCallback } from 'react'

const ANALYZE_URL = '/analyze'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILES = 12

/* Formatea numeros como moneda */
const currency = (value) =>
  new Intl.NumberFormat('es-GT', {
    style: 'currency',
    currency: 'GTQ',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0)

/* Devuelve color segun la puntuacion (0-100) */
const scoreColor = (score) => {
  if (score >= 75) return { text: 'text-emerald-600', bar: 'bg-emerald-500', ring: 'stroke-emerald-500' }
  if (score >= 50) return { text: 'text-amber-600', bar: 'bg-amber-500', ring: 'stroke-amber-500' }
  return { text: 'text-rose-600', bar: 'bg-rose-500', ring: 'stroke-rose-500' }
}

/* --- Componentes de presentacion --- */

function ScoreRing({ score, size = 132, stroke = 12 }) {
  const clamped = Math.max(0, Math.min(100, score))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (clamped / 100) * circumference
  const color = scoreColor(clamped)

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-slate-200"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${color.ring} transition-all duration-700 ease-out`}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={`text-4xl font-bold ${color.text}`}>{Math.round(clamped)}</span>
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">de 100</span>
      </div>
    </div>
  )
}

function ScoreBar({ label, score, hint }) {
  const clamped = Math.max(0, Math.min(100, score))
  const color = scoreColor(clamped)
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-700">{label}</span>
          {hint && (
            <span className="group relative cursor-help text-slate-300">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-48 -translate-x-1/2 rounded-lg bg-slate-800 px-3 py-2 text-xs font-normal text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {hint}
              </span>
            </span>
          )}
        </div>
        <span className={`text-sm font-bold ${color.text}`}>{Math.round(clamped)}</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color.bar} transition-all duration-700 ease-out`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}

function RevenueCard({ label, value, emphasis }) {
  return (
    <div
      className={`rounded-2xl border p-5 text-center transition ${
        emphasis
          ? 'border-indigo-200 bg-gradient-to-b from-indigo-50 to-white shadow-sm'
          : 'border-slate-200 bg-white'
      }`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${emphasis ? 'text-indigo-600' : 'text-slate-700'}`}>
        {currency(value)}
      </p>
    </div>
  )
}

/* --- App principal --- */

export default function App() {
  const [files, setFiles] = useState([])
  const [previews, setPreviews] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const inputRef = useRef(null)

  const addFiles = useCallback((incoming) => {
    setError('')
    const valid = Array.from(incoming).filter((f) => ACCEPTED_TYPES.includes(f.type))
    if (valid.length !== incoming.length) {
      setError('Algunos archivos se ignoraron. Solo se admiten JPG, PNG y WEBP.')
    }
    setFiles((prev) => {
      const merged = [...prev, ...valid].slice(0, MAX_FILES)
      return merged
    })
    setPreviews((prev) => {
      const next = valid.map((f) => ({ url: URL.createObjectURL(f), name: f.name, size: f.size }))
      return [...prev, ...next].slice(0, MAX_FILES)
    })
  }, [])

  const removeFile = (index) => {
    setPreviews((prev) => {
      const target = prev[index]
      if (target) URL.revokeObjectURL(target.url)
      return prev.filter((_, i) => i !== index)
    })
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const clearAll = () => {
    previews.forEach((p) => URL.revokeObjectURL(p.url))
    setPreviews([])
    setFiles([])
    setResult(null)
    setError('')
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files)
  }

  const analyze = async () => {
    if (!files.length) {
      setError('Agrega al menos una imagen para analizar.')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)

    const formData = new FormData()
    files.forEach((file) => formData.append('images', file))

    try {
      const res = await fetch(ANALYZE_URL, { method: 'POST', body: formData })
      if (!res.ok) {
        throw new Error(`El servidor respondió con estado ${res.status}`)
      }
      const data = await res.json()
      if (data?.status === false) {
        throw new Error(data?.message || 'El análisis no pudo completarse.')
      }
      setResult(data)
    } catch (err) {
      setError(err.message || 'No se pudo conectar con el servicio de análisis.')
    } finally {
      setLoading(false)
    }
  }

  const details = result?.details

  const scoreItems = details
    ? [
        { key: 'cleanlinessScore', label: 'Limpieza', hint: 'Qué tan limpia y ordenada se ve la tienda.' },
        { key: 'stockingScore', label: 'Abastecimiento', hint: 'Nivel de stock y disponibilidad de producto en anaquel.' },
        { key: 'organizationScore', label: 'Organización', hint: 'Distribución y orden de los productos.' },
        { key: 'visibilityScore', label: 'Visibilidad', hint: 'Qué tan visibles y accesibles están los productos clave.' },
      ]
    : []

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M8.25 6.75h.008v.008H8.25V6.75z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3.75h18a.75.75 0 01.75.75v15a.75.75 0 01-.75.75H3a.75.75 0 01-.75-.75v-15A.75.75 0 013 3.75z" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">Análisis Visual de Tienda</h1>
            <p className="text-sm text-slate-500">Sube fotos de tu tienda y obtén estimaciones de ingresos y puntuaciones.</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {/* Guia rapida */}
        <ol className="mb-8 grid gap-3 sm:grid-cols-3">
          {[
            { n: 1, t: 'Sube tus imágenes', d: 'Arrastra o selecciona fotos (JPG, PNG o WEBP).' },
            { n: 2, t: 'Analiza', d: 'Enviamos las imágenes al motor de análisis.' },
            { n: 3, t: 'Revisa resultados', d: 'Ingresos estimados y puntuaciones de tu tienda.' },
          ].map((step) => (
            <li key={step.n} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-600">
                {step.n}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-800">{step.t}</p>
                <p className="text-xs text-slate-500">{step.d}</p>
              </div>
            </li>
          ))}
        </ol>

        {/* Zona de carga */}
        <section
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          aria-label="Cargar imágenes"
        >
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragActive(true)
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
              dragActive ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/40'
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="mb-3 h-10 w-10 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="font-semibold text-slate-700">Arrastra tus imágenes aquí o haz clic para elegir</p>
            <p className="mt-1 text-xs text-slate-400">JPG · PNG · WEBP · hasta {MAX_FILES} imágenes</p>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(',')}
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) addFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>

          {/* Miniaturas */}
          {previews.length > 0 && (
            <div className="mt-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">
                  {previews.length} imagen{previews.length > 1 ? 'es' : ''} seleccionada{previews.length > 1 ? 's' : ''}
                </p>
                <button
                  onClick={clearAll}
                  className="text-xs font-semibold text-rose-500 hover:text-rose-600"
                >
                  Quitar todas
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {previews.map((p, i) => (
                  <div key={p.url} className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200">
                    <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                    <button
                      onClick={() => removeFile(i)}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100"
                      aria-label="Quitar imagen"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Accion */}
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-end">
            {error && (
              <p className="mr-auto flex items-center gap-2 text-sm font-medium text-rose-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                {error}
              </p>
            )}
            <button
              onClick={analyze}
              disabled={loading || files.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {loading ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Analizando…
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                  </svg>
                  Analizar tienda
                </>
              )}
            </button>
          </div>
        </section>

        {/* Resultados */}
        {result && details && (
          <section className="mt-8 space-y-6" aria-label="Resultados del análisis">
            {result.message && (
              <div className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="mt-0.5 h-5 w-5 flex-none text-indigo-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <p className="text-sm text-indigo-800">{result.message}</p>
              </div>
            )}

            {/* Puntuacion general + tipo de producto */}
            <div className="grid gap-6 md:grid-cols-3">
              <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Puntuación general</p>
                <ScoreRing score={details.overallStoreScore} />
              </div>

              <div className="md:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">Tipo de producto</p>
                  <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-semibold text-violet-700">
                    {details.productType || '—'}
                  </span>
                </div>
                <div className="space-y-4">
                  {scoreItems.map((item) => (
                    <ScoreBar key={item.key} label={item.label} score={details[item.key]} hint={item.hint} />
                  ))}
                </div>
              </div>
            </div>

            {/* Ingresos estimados */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
                </svg>
                <h2 className="text-base font-bold text-slate-800">Ingresos estimados</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <RevenueCard label="Mínimo" value={details.estimatedMinimumRevenue} />
                <RevenueCard label="Esperado" value={details.estimatedExpectedRevenue} emphasis />
                <RevenueCard label="Máximo" value={details.estimatedMaximumRevenue} />
              </div>
              <p className="mt-4 text-center text-xs text-slate-400">
                Estimaciones generadas automáticamente a partir del análisis visual. Valores de referencia.
              </p>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        Trasdevision · Interfaz de análisis de tienda
      </footer>
    </div>
  )
}
