import { useState, useRef, useCallback, useEffect } from 'react'

const ANALYZE_URL = 'https://innova.genesisempresarial.com/genesis-estimator/analyze'
//const ANALYZE_URL = 'http://localhost:3000/analyze'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_FILES = 12

/* Formatea numeros como moneda */
const currency = (value) =>
  new Intl.NumberFormat('es-GT', {
    style: 'currency',
    currency: 'GTQ',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0)

/* Formatea numeros enteros con separadores de miles */
const integer = (value) =>
  new Intl.NumberFormat('es-GT', { maximumFractionDigits: 0 }).format(
    Number.isFinite(value) ? value : 0,
  )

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

const availableNumber = (value, formatter = integer) =>
  Number.isFinite(value) ? formatter(value) : '—'

const priceChannelLabel = (channel) => ({
  retail: 'Minorista',
  wholesale: 'Mayorista',
  'farm-gate': 'En finca',
}[channel] || channel)

function RevenueRange({ minimum, expected, maximum }) {
  const hasValues = [minimum, expected, maximum].every(Number.isFinite)
  const isOrdered = hasValues && minimum <= expected && expected <= maximum
  const sameValue = isOrdered && minimum === maximum
  const expectedPosition = isOrdered && !sameValue
    ? ((expected - minimum) / (maximum - minimum)) * 100
    : 50

  return (
    <div className="rounded-2xl border border-emerald-100 bg-white/80 p-4 sm:p-6">
      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Ingreso mínimo', value: minimum },
          { label: 'Ingreso esperado', value: expected, emphasis: true },
          { label: 'Ingreso máximo', value: maximum },
        ].map(({ label, value, emphasis }) => (
          <div key={label} className={`min-w-0 rounded-xl p-3 ${emphasis ? 'bg-indigo-50 ring-1 ring-indigo-100' : 'bg-slate-50'}`}>
            <dt className={`text-sm font-medium ${emphasis ? 'text-indigo-700' : 'text-slate-600'}`}>{label}</dt>
            <dd className={`mt-1 break-words text-2xl font-bold tabular-nums ${emphasis ? 'text-indigo-700' : 'text-slate-800'}`}>
              {availableNumber(value, currency)}
            </dd>
          </div>
        ))}
      </dl>

      {isOrdered ? (
        <>
          <div
            role="img"
            aria-label={`Rango de ingresos: mínimo ${currency(minimum)}, esperado ${currency(expected)}, máximo ${currency(maximum)}.${sameValue ? ' Los tres escenarios coinciden.' : ''}`}
            className="px-2 pb-2 pt-8"
          >
            <div className={`relative h-3 rounded-full ${sameValue ? 'bg-indigo-200' : 'bg-gradient-to-r from-emerald-200 via-emerald-400 to-teal-600'}`}>
              {!sameValue && (
                <>
                  <span className="absolute left-0 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-400 bg-white" />
                  <span className="absolute right-0 top-1/2 h-4 w-4 translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-teal-600 bg-white" />
                </>
              )}
              <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${expectedPosition}%` }}>
                <span className="block h-8 w-1 rounded-full bg-indigo-600 ring-4 ring-white" />
                <span className="absolute -top-1 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-indigo-600 ring-2 ring-white" />
              </span>
            </div>
          </div>
          {!sameValue && (
            <div aria-hidden="true" className="mt-2 flex justify-between text-sm text-slate-500">
              <span>Mínimo</span>
              <span>Máximo</span>
            </div>
          )}
          <p className="mt-4 flex items-start gap-2 text-sm text-slate-600">
            <span aria-hidden="true" className="mt-1 h-3 w-1 shrink-0 rounded-full bg-indigo-600" />
            {sameValue ? 'Los tres escenarios tienen el mismo ingreso.' : 'La marca indica el ingreso esperado dentro del rango estimado.'}
          </p>
        </>
      ) : (
        <p className="mt-4 text-sm text-slate-500">
          {hasValues ? 'Los valores recibidos no forman un rango ordenado.' : 'No hay datos suficientes para mostrar el rango de ingresos.'}
        </p>
      )}
    </div>
  )
}

function CropEstimationDetails({ metadata }) {
  if (!metadata || Object.keys(metadata).length === 0) return null

  const confidenceLabel = (value) => ({ low: 'Baja', medium: 'Media', high: 'Alta' }[value] || value)
  const observations = Array.isArray(metadata.visualObservations) ? metadata.visualObservations : []
  const assumptions = Array.isArray(metadata.assumptions) ? metadata.assumptions : []
  const warnings = Array.isArray(metadata.warnings) ? metadata.warnings : []
  const verification = {
    unverified: 'Sin verificar',
    verified: 'Verificada',
  }[metadata.verificationStatus] || metadata.verificationStatus

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm" aria-label="Base de la estimación">
      <h2 className="text-base font-bold text-slate-800">Base de la estimación</h2>
      {metadata.scenarioType && (
        <p className="mt-1 text-sm text-slate-600">
          {metadata.scenarioType === 'healthy-typical-potential'
            ? 'Potencial del cultivo bajo condiciones saludables habituales, por ciclo.'
            : metadata.scenarioType}
        </p>
      )}
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Confianza del modelo', confidenceLabel(metadata.modelConfidence)],
          ['Confianza visual', confidenceLabel(metadata.visualConfidence)],
          ['Verificación', verification],
          ['Consistencia', { consistent: 'Consistente', inconsistent: 'Inconsistente' }[metadata.consistencyStatus] || metadata.consistencyStatus],
        ].filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="rounded-xl bg-slate-50 p-4">
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="mt-1 font-semibold text-slate-800">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 space-y-2 text-sm text-slate-600">
        {metadata.source && <p><span className="font-semibold">Fuente:</span> {metadata.source === 'model-knowledge' ? 'Conocimiento del modelo' : metadata.source}</p>}
        {metadata.visualIdentifiedCrop && <p><span className="font-semibold">Cultivo identificado en imágenes:</span> {metadata.visualIdentifiedCrop}</p>}
        {typeof metadata.visualEvidenceSufficient === 'boolean' && (
          <p><span className="font-semibold">Evidencia visual:</span> {metadata.visualEvidenceSufficient ? 'Suficiente para el análisis' : 'Insuficiente para el análisis'}</p>
        )}
        {metadata.isHypothetical === true && <p className="font-medium text-amber-800">Esta estimación corresponde a un escenario hipotético.</p>}
      </div>
      {(observations.length > 0 || assumptions.length > 0) && (
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          {[
            ['Observaciones visuales', observations],
            ['Supuestos de la estimación', assumptions],
          ].filter(([, items]) => items.length > 0).map(([label, items]) => (
            <div key={label}>
              <h3 className="text-sm font-semibold text-slate-700">{label}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                {items.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
      {warnings.length > 0 && (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <h3 className="font-semibold">Consideraciones de la estimación</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {warnings.map((warning, index) => <li key={`${warning}-${index}`}>{warning}</li>)}
          </ul>
        </div>
      )}
    </section>
  )
}

function StatCard({ label, value, hint, accent = 'slate' }) {
  const accents = {
    slate: { value: 'text-slate-700', icon: 'bg-slate-100 text-slate-500' },
    rose: { value: 'text-rose-600', icon: 'bg-rose-100 text-rose-500' },
    emerald: { value: 'text-emerald-600', icon: 'bg-emerald-100 text-emerald-500' },
    amber: { value: 'text-amber-600', icon: 'bg-amber-100 text-amber-500' },
  }
  const tone = accents[accent] || accents.slate
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${tone.value}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

/* Tarjeta de detalle con titulo y descripcion */
function DetailCard({ label, title, description, accent = 'slate' }) {
  const accents = {
    slate: 'text-slate-800',
    emerald: 'text-emerald-600',
    indigo: 'text-indigo-600',
  }
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-lg font-bold ${accents[accent] || accents.slate}`}>{title || '—'}</p>
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
    </div>
  )
}

/* Devuelve estilos segun el estado del mercado */
const marketStatusStyle = (status) => {
  const normalized = (status || '').toLowerCase()
  if (['favorable', 'bueno', 'buena', 'alto', 'alta'].some((s) => normalized.includes(s))) {
    return 'bg-emerald-100 text-emerald-700'
  }
  if (['desfavorable', 'malo', 'mala', 'bajo', 'baja', 'riesgo'].some((s) => normalized.includes(s))) {
    return 'bg-rose-100 text-rose-700'
  }
  return 'bg-amber-100 text-amber-700'
}

/* --- Vista de resultados: flujo de cultivo (crop) --- */

function CropResult({ details }) {
  const prices = details.recentProductionPrices || {}
  const priceSource = details.recentProductionPricesSource || {}
  const metadata = details.estimationMetadata || {}
  const harvest = details.harvestCycle || {}
  const nonProduction = details.nonProductionPeriod || {}
  const productionPeriod = details.productionPeriod || {}
  const production = details.expectedProduction || {}
  const yieldPerHectare = details.yieldPerHectare || {}
  const land = details.landUsed || {}
  const market = details.localMarketHealth || {}
  const salesUnit = details.mainSalesUnit || {}
  const presentation = details.productPresentation || {}
  const riskFactors = Array.isArray(details.riskFactors) ? details.riskFactors : []
  const unitName = salesUnit.name || 'unidad'
  const yieldUnit = metadata.yieldReference?.baseUnit || metadata.commercialUnit?.baseUnit || unitName
  const priceChannel = priceChannelLabel(priceSource.salesChannel || metadata.priceChannel)

  return (
    <div className="space-y-6">
      {/* Resumen del cultivo */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Salud del mercado local</p>
          <ScoreRing score={market.score} />
          {market.status && (
            <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${marketStatusStyle(market.status)}`}>
              {market.status}
            </span>
          )}
        </div>

        <div className="md:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Diagnóstico del cultivo</p>
              <h2 className="mt-1 text-xl font-bold text-slate-800">{details.cropType || 'Cultivo no identificado'}</h2>
            </div>
            {typeof details.matchesExpectedProductType === 'boolean' && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                  details.matchesExpectedProductType ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  {details.matchesExpectedProductType ? (
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  ) : (
                    <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  )}
                </svg>
                {details.matchesExpectedProductType ? 'Coincide con lo esperado' : 'No coincide con lo esperado'}
              </span>
            )}
          </div>
          <div className="space-y-4">
            <ScoreBar label="Salud de la planta" score={details.plantHealthPercentage} hint="Estado general del cultivo observado en las imágenes." />
            <ScoreBar label="Limpieza del terreno" score={details.landCleanlinessPercentage} hint="Qué tan limpio y libre de maleza está el terreno." />
          </div>
          <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <DetailCard label="Unidad principal de venta" title={salesUnit.name} description={salesUnit.description} accent="indigo" />
            <DetailCard label="Presentación del producto" title={presentation.name} description={presentation.description} accent="emerald" />
          </div>
        </div>
      </div>

      {/* Precios de produccion reciente */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
          </svg>
          <div>
            <h2 className="text-base font-bold text-slate-800">Precios de producción reciente</h2>
            <p className="text-xs text-slate-400">Precio estimado por {unitName}</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <RevenueCard label="Mínimo" value={prices.minimum} />
          <RevenueCard label="Promedio" value={prices.average} emphasis />
          <RevenueCard label="Máximo" value={prices.maximum} />
        </div>
        {(Object.keys(priceSource).length > 0 || priceChannel) && (
          <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
            <div className="flex flex-wrap items-center gap-2">
              {priceSource.type === 'model-estimate' ? (
                <span className="rounded-full bg-amber-100 px-3 py-1 font-medium text-amber-800">Precio estimado por el modelo</span>
              ) : priceSource.source && (
                <span className="font-semibold">Fuente: {priceSource.source}</span>
              )}
              {priceChannel && <span className="rounded-full bg-white px-3 py-1 ring-1 ring-slate-200">Canal: {priceChannel}</span>}
              {priceSource.analyzedAt && <span>Fecha de análisis: <time dateTime={priceSource.analyzedAt}>{priceSource.analyzedAt}</time></span>}
            </div>
            {priceSource.description && <p className="mt-3">{priceSource.description}</p>}
          </div>
        )}
      </div>

      {/* Ingresos estimados */}
      <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-4-9.75h5.25a2.25 2.25 0 010 4.5H10.5a2.25 2.25 0 000 4.5H16" />
          </svg>
          <div>
            <h2 className="text-base font-bold text-slate-800">Rango de ingresos brutos por ciclo</h2>
            <p className="text-sm text-slate-500">Escenarios mínimo, esperado y máximo para la superficie analizada{priceChannel ? ` · Canal ${priceChannel.toLowerCase()}` : ''}.</p>
          </div>
        </div>
        <RevenueRange
          minimum={details.estimatedMinimumRevenue}
          expected={details.estimatedExpectedRevenue}
          maximum={details.estimatedMaximumRevenue}
        />
        <p className="mt-3 text-sm text-slate-500">Ingresos brutos potenciales por ciclo, sin descontar costos.</p>
      </div>

      {/* Produccion, ciclo y terreno */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
          </svg>
          <div>
            <h2 className="text-base font-bold text-slate-800">Producción y planificación del ciclo</h2>
            <p className="text-xs text-slate-400">Rendimiento, ventana productiva y duración del ciclo completo</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label="Producción esperada"
            value={availableNumber(production.expected)}
            hint={`Rango: ${availableNumber(production.minimum)} – ${availableNumber(production.maximum)} por ciclo · Unidad: ${unitName}`}
            accent="emerald"
          />
          <StatCard
            label={`Rendimiento por hectárea`}
            value={`${availableNumber(yieldPerHectare.expected)} ${yieldUnit}/ha`}
            hint={`Rango: ${availableNumber(yieldPerHectare.minimum)} – ${availableNumber(yieldPerHectare.maximum)} ${yieldUnit}/ha por ciclo. ${yieldPerHectare.description || ''}`}
            accent="emerald"
          />
          <StatCard
            label="Ventana productiva"
            value={`${integer(productionPeriod.minimumDays)} – ${integer(productionPeriod.maximumDays)} días`}
            hint={productionPeriod.description}
          />
          <StatCard
            label="Periodo sin producción"
            value={`${integer(nonProduction.minimumDays)} – ${integer(nonProduction.maximumDays)} días`}
            hint={nonProduction.description}
            accent="amber"
          />
          <StatCard
            label="Ciclo completo"
            value={`${integer(harvest.minimumDays)} – ${integer(harvest.maximumDays)} días`}
            hint={harvest.description}
          />
          <StatCard
            label={land.source === 'assumed' ? 'Superficie ilustrativa' : 'Superficie del terreno'}
            value={`${integer(land.squareMeters)} m²`}
            hint={land.description || (land.source ? `Fuente: ${land.source}` : undefined)}
          />
        </div>
        {land.source === 'assumed' && (
          <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            La superficie indicada es un supuesto ilustrativo, no una medición del terreno ni un promedio verificado.
          </p>
        )}
        {market.description && (
          <p className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
            <span className="font-semibold text-slate-700">Mercado local:</span> {market.description}
          </p>
        )}
      </div>

      {/* Factores de riesgo */}
      {(Number.isFinite(details.riskPercentage) || riskFactors.length > 0) && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <div>
              <h2 className="text-base font-bold text-slate-800">Factores de riesgo</h2>
              <p className="text-xs text-slate-400">Condiciones que pueden afectar el cultivo</p>
            </div>
          </div>
          {Number.isFinite(details.riskPercentage) && (
            <p className="mb-4 text-sm text-slate-600">Riesgo estimado: <span className="font-bold text-amber-700">{integer(details.riskPercentage)}%</span></p>
          )}
          <div className="flex flex-wrap gap-2">
            {riskFactors.map((factor, i) => (
              <span key={`${factor}-${i}`} className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                {factor}
              </span>
            ))}
          </div>
        </div>
      )}
      <CropEstimationDetails metadata={metadata} />
    </div>
  )
}

function TraditionalInventoryOverview({ details }) {
  const coverageDays = Number(details.estimatedInventoryCoverageDays)
  const monthlyConsumption = Number(details.estimatedMonthlyInventoryConsumptionPercentage)
  const coverageProgress = Number.isFinite(coverageDays)
    ? Math.max(0, Math.min(100, (coverageDays / 365) * 100))
    : 0
  const coverageMonths = Number.isFinite(coverageDays) ? coverageDays / 30 : 0
  const hasCoverage = Number.isFinite(coverageDays)
  const hasConsumption = Number.isFinite(monthlyConsumption)

  if (!hasCoverage && !hasConsumption) return null

  return (
    <section className="overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-900 p-6 text-white shadow-lg shadow-indigo-950/10">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Flujo tradicional · salud del inventario
          </span>
          <h2 className="mt-4 text-xl font-bold">¿Cuánto puede durar el stock?</h2>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-indigo-100/80">
            Una lectura rápida de la cobertura y el ritmo de salida estimados para el inventario visible.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 sm:min-w-44">
          <p className="text-xs font-medium uppercase tracking-wide text-indigo-100/70">Valor estimado del stock</p>
          <p className="mt-1 text-2xl font-bold">{currency(details.estimatedInventoryValue)}</p>
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {hasCoverage && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-indigo-100/80">Cobertura estimada</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">
                  {integer(coverageDays)} <span className="text-base font-medium text-indigo-100/70">días</span>
                </p>
              </div>
              <p className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold text-indigo-50">
                ≈ {coverageMonths.toLocaleString('es-GT', { maximumFractionDigits: 1 })} meses
              </p>
            </div>
            <div className="mt-5">
              <div
                className="h-3 overflow-hidden rounded-full bg-white/15"
                role="meter"
                aria-label="Cobertura de inventario respecto a un año"
                aria-valuemin={0}
                aria-valuemax={365}
                aria-valuenow={Math.min(365, Math.max(0, coverageDays))}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-sky-300 to-emerald-300 transition-all duration-1000 ease-out"
                  style={{ width: `${coverageProgress}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-[11px] font-medium text-indigo-100/60">
                <span>1 mes</span>
                <span>6 meses</span>
                <span>12 meses · referencia</span>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-indigo-100/70">
              La barra compara la cobertura estimada con un año; no representa una meta de inventario.
            </p>
          </div>
        )}

        {hasConsumption && (
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.07] p-5">
            <div>
              <p className="text-sm font-medium text-indigo-100/80">Consumo mensual estimado</p>
              <p className="mt-1 text-3xl font-bold tabular-nums">
                {monthlyConsumption.toLocaleString('es-GT', { maximumFractionDigits: 1 })}%
              </p>
              <p className="mt-3 text-sm leading-relaxed text-indigo-100/70">
                Del valor del inventario se estima que sale cada mes, según el ritmo observado.
              </p>
            </div>
            <div className="mt-5 flex items-center gap-3 rounded-xl bg-white/10 p-3">
              <div className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-emerald-300/15 text-emerald-200">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l5.25-5.25 3 3L19.5 10.5M14.25 10.5h5.25v5.25" />
                </svg>
              </div>
              <p className="text-xs leading-relaxed text-indigo-50/80">
                Un consumo más rápido puede requerir reposición más frecuente para evitar faltantes.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

/* --- App principal --- */

export default function App() {
  const [productType, setProductType] = useState('herrería')
  const [specialObservations, setSpecialObservations] = useState('')
  const [files, setFiles] = useState([])
  const [previews, setPreviews] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [selectedPreview, setSelectedPreview] = useState(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!selectedPreview) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setSelectedPreview(null)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedPreview])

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
      if (target?.url === selectedPreview?.url) setSelectedPreview(null)
      if (target) URL.revokeObjectURL(target.url)
      return prev.filter((_, i) => i !== index)
    })
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const clearAll = () => {
    previews.forEach((p) => URL.revokeObjectURL(p.url))
    setSelectedPreview(null)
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
    if (!productType.trim()) {
      setError('Indica un tipo de producto antes de analizar.')
      return
    }
    if (!files.length) {
      setError('Agrega al menos una imagen para analizar.')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)

    const formData = new FormData()
    formData.append('productType', productType.trim())
    formData.append('specialObservations', specialObservations.trim())
    files.forEach((file) => formData.append('images', file))

    try {
      const res = await fetch(ANALYZE_URL, {
        method: 'POST',
        headers: {
          'x-api-key': 'GENESIS_ESTIMATOR_lEYEihKMHzRGh5ccnKPOanQI7yJBoXLR',
        },
        body: formData,
      })
      const contentType = res.headers.get('content-type') || ''
      const data = contentType.includes('application/json') ? await res.json() : null

      if (!res.ok) {
        if (data) setResult(data)
        throw new Error(data?.message || `El servidor respondió con estado ${res.status}`)
      }

      if (data?.status === false) {
        setResult(data)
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
  const businessFlow = result?.businessFlow
  const isCrop = businessFlow === 'crop'
  const isTraditional = businessFlow === 'traditional'
  const expectedRevenue = Number(details?.estimatedExpectedRevenue) || 0
  const monthlyProfit = Number(details?.estimatedMonthlyProfit) || 0
  const profitMargin = expectedRevenue > 0 ? (monthlyProfit / expectedRevenue) * 100 : 0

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
            <p className="text-sm text-slate-500">Evalúa ingresos, activos y condiciones operativas a partir de imágenes.</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {/* Guia rapida */}
        <ol className="mb-8 grid gap-3 sm:grid-cols-3">
          {[
            { n: 1, t: 'Define el producto', d: 'Ejemplo: abarrotes, bebidas, limpieza.' },
            { n: 2, t: 'Sube tus imágenes', d: 'Arrastra o selecciona fotos (JPG, PNG o WEBP).' },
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
          <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label htmlFor="productType" className="mb-2 block text-sm font-semibold text-slate-700">
              Tipo de producto
            </label>
            <input
              id="productType"
              type="text"
              value={productType}
              onChange={(e) => setProductType(e.target.value)}
              placeholder="herrería"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <label htmlFor="specialObservations" className="mb-2 block text-sm font-semibold text-slate-700">
              Observaciones especiales (opcional)
            </label>
            <textarea
              id="specialObservations"
              value={specialObservations}
              onChange={(e) => setSpecialObservations(e.target.value)}
              rows={3}
              placeholder="Ubicado en una aldea; el acceso es de terracería durante la lluvia"
              aria-describedby="specialObservationsHelp"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
            <p id="specialObservationsHelp" className="mt-2 text-xs text-slate-500">
              Agrega contexto sobre la ubicación, el acceso u otras condiciones relevantes para el análisis.
            </p>
          </div>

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
                    <button
                      type="button"
                      onClick={() => setSelectedPreview(p)}
                      className="h-full w-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
                      aria-label={`Ver ${p.name} en tamaño completo`}
                    >
                      <img src={p.url} alt={p.name} className="h-full w-full object-cover transition duration-200 group-hover:scale-105" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFile(i)}
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition hover:bg-black/80 focus:opacity-100 group-hover:opacity-100"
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
                  Analizar {productType.trim() || 'tienda'}
                </>
              )}
            </button>
          </div>
        </section>

        {/* Resultados */}
        {result && (result.message || details) && (
          <section className="mt-8 space-y-6" aria-label="Resultados del análisis">
            {result.message && (
              <div
                className={`flex items-start gap-3 rounded-2xl border p-4 ${
                  result.status === false ? 'border-rose-200 bg-rose-50' : 'border-indigo-100 bg-indigo-50'
                }`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className={`mt-0.5 h-5 w-5 flex-none ${result.status === false ? 'text-rose-500' : 'text-indigo-500'}`}
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <p className={`text-sm ${result.status === false ? 'text-rose-800' : 'text-indigo-800'}`}>
                  {result.message}
                </p>
              </div>
            )}

            {/* Vista de cultivo */}
            {details && isCrop && <CropResult details={details} />}

            {details && isTraditional && <TraditionalInventoryOverview details={details} />}

            {/* Resumen ejecutivo */}
            {details && !isCrop && (
              <div className="grid gap-6 md:grid-cols-3">
              <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Puntuación general</p>
                <ScoreRing score={details.overallStoreScore} />
              </div>

              <div className="md:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Diagnóstico del negocio</p>
                    <h2 className="mt-1 text-xl font-bold text-slate-800">{details.productType || 'Tipo no identificado'}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {typeof details.matchesExpectedProductType === 'boolean' && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                          details.matchesExpectedProductType
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                          {details.matchesExpectedProductType ? (
                            <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                          ) : (
                            <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                          )}
                        </svg>
                        {details.matchesExpectedProductType ? 'Coincide con lo esperado' : 'No coincide con lo esperado'}
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-4">
                  {scoreItems.map((item) => (
                    <ScoreBar key={item.key} label={item.label} score={details[item.key]} hint={item.hint} />
                  ))}
                </div>
              </div>
              </div>
            )}

            {/* Panorama financiero */}
            {details && !isCrop && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
                </svg>
                <div>
                  <h2 className="text-base font-bold text-slate-800">Panorama financiero mensual</h2>
                  <p className="text-xs text-slate-400">Rango de ingresos y resultado esperado</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <RevenueCard label="Mínimo" value={details.estimatedMinimumRevenue} />
                <RevenueCard label="Esperado" value={details.estimatedExpectedRevenue} emphasis />
                <RevenueCard label="Máximo" value={details.estimatedMaximumRevenue} />
              </div>
              <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Ticket promedio"
                  value={currency(details.estimatedAverageTicket)}
                  hint="Valor estimado por compra"
                />
                <StatCard label="Gastos estimados" value={currency(details.estimatedMonthlyExpenses)} accent="rose" />
                <StatCard label="Ganancia estimada" value={currency(details.estimatedMonthlyProfit)} accent="emerald" />
                <StatCard label="Margen estimado" value={`${integer(profitMargin)}%`} hint="Ganancia sobre ingreso esperado" accent="amber" />
              </div>
              <p className="mt-4 text-xs text-slate-400">Valores mensuales de referencia generados a partir del análisis visual.</p>
              </div>
            )}

            {/* Activos identificados */}
            {details && !isCrop && (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h12M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5M9 11.25v1.5M12 9v3.75m3-6v6" />
                  </svg>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Activos identificados</h2>
                    <p className="text-xs text-slate-400">Inventario y herramientas visibles en las imágenes</p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <StatCard label="Valor total del inventario" value={currency(details.estimatedInventoryValue)} hint="Estimación global, incluidos artículos no desglosados" />
                  <StatCard label="Valor total de herramientas" value={currency(details.estimatedWorkToolsValue)} hint="Estimación global de equipo de trabajo" accent="amber" />
                </div>

                {Array.isArray(details.inventoryItems) && details.inventoryItems.length > 0 && (
                  <div className="mt-6">
                    <div className="mb-3 flex items-end justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-700">Inventario identificado</p>
                      <p className="text-xs text-slate-400">Muestra visible</p>
                    </div>
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                            <th className="px-4 py-3">Artículo</th>
                            <th className="px-4 py-3 text-right">Cantidad</th>
                            <th className="px-4 py-3 text-right">Precio unitario</th>
                            <th className="px-4 py-3 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {details.inventoryItems.map((item, i) => (
                            <tr key={`${item.name}-${i}`} className="border-b border-slate-100 last:border-0">
                              <td className="px-4 py-3 font-medium text-slate-700">{item.name}</td>
                              <td className="px-4 py-3 text-right text-slate-600">{integer(item.quantity)}</td>
                              <td className="px-4 py-3 text-right text-slate-600">{currency(item.unitPrice)}</td>
                              <td className="px-4 py-3 text-right font-semibold text-slate-700">{currency(item.subtotal)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-slate-50 font-semibold text-slate-700">
                            <td className="px-4 py-3" colSpan={3}>Subtotal identificado</td>
                            <td className="px-4 py-3 text-right">
                              {currency(
                                details.inventoryItems.reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0),
                              )}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}

                {Array.isArray(details.workTools) && details.workTools.length > 0 && (
                  <div className="mt-6">
                    <div className="mb-3 flex items-end justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-700">Herramientas identificadas</p>
                      <p className="text-xs text-slate-400">Muestra visible</p>
                    </div>
                    <div className="overflow-x-auto rounded-2xl border border-slate-200">
                      <table className="w-full min-w-[640px] text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-amber-50/60 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                            <th className="px-4 py-3">Herramienta</th>
                            <th className="px-4 py-3 text-right">Cantidad</th>
                            <th className="px-4 py-3 text-right">Precio unitario</th>
                            <th className="px-4 py-3 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {details.workTools.map((tool, i) => (
                            <tr key={`${tool.description}-${i}`} className="border-b border-slate-100 transition-colors hover:bg-amber-50/30 last:border-0">
                              <td className="px-4 py-3 font-medium text-slate-700">{tool.description}</td>
                              <td className="px-4 py-3 text-right tabular-nums text-slate-600">{integer(tool.quantity)}</td>
                              <td className="px-4 py-3 text-right tabular-nums text-slate-600">{currency(tool.unitPrice)}</td>
                              <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-700">{currency(tool.approximatePrice)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t border-amber-100 bg-amber-50/60 font-semibold text-slate-700">
                            <td className="px-4 py-3" colSpan={3}>Subtotal identificado</td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {currency(details.workTools.reduce((sum, tool) => sum + (Number(tool.approximatePrice) || 0), 0))}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      {selectedPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada de ${selectedPreview.name}`}
          onClick={() => setSelectedPreview(null)}
        >
          <div className="relative flex max-h-full max-w-6xl flex-col items-center" onClick={(event) => event.stopPropagation()}>
            <img
              src={selectedPreview.url}
              alt={selectedPreview.name}
              className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
            />
            <p className="mt-3 max-w-full truncate text-sm font-medium text-white/90">{selectedPreview.name}</p>
            <button
              type="button"
              onClick={() => setSelectedPreview(null)}
              className="absolute -right-2 -top-2 flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-lg transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 sm:-right-5 sm:-top-5"
              aria-label="Cerrar vista ampliada"
              autoFocus
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        Trasdevision · Interfaz de análisis de tienda
      </footer>
    </div>
  )
}
