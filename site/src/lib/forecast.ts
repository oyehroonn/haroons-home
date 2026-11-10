/**
 * Forecasting that runs in the browser: Holt-Winters smoothing with the season found by
 * autocorrelation and the smoothing weights chosen on a holdout. Residuals give the anomalies,
 * the prediction band and a change-point. Plain arrays in, plain arrays out.
 */

export type Fit = {
  fitted: number[]
  forecast: number[]
  lower80: number[]
  upper80: number[]
  lower95: number[]
  upper95: number[]
  residuals: number[]
  season: number
  alpha: number
  beta: number
  gamma: number
  mape: number | null
  naiveMape: number | null
  rmse: number
  anomalies: number[]
  changepoint: number | null
  drift: boolean
}

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length)

function std(xs: number[]) {
  const m = mean(xs)
  return Math.sqrt(mean(xs.map(x => (x - m) * (x - m))))
}

/** Robust spread: median absolute deviation scaled to look like a standard deviation. */
function madSpread(xs: number[]) {
  const sorted = [...xs].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  const deviations = xs.map(x => Math.abs(x - median)).sort((a, b) => a - b)
  return 1.4826 * deviations[Math.floor(deviations.length / 2)] || std(xs) || 1
}

/** Picks the season length from the autocorrelation of the detrended series, or 1 if nothing stands out. */
export function findSeason(y: number[]) {
  const n = y.length
  if (n < 12) return 1
  // take out the straight-line trend first so a slope does not read as a very long season
  const xs = y.map((_, i) => i)
  const mx = mean(xs)
  const my = mean(y)
  const slope = xs.reduce((s, x, i) => s + (x - mx) * (y[i] - my), 0) / Math.max(1e-9, xs.reduce((s, x) => s + (x - mx) * (x - mx), 0))
  const detrended = y.map((v, i) => v - (my + slope * (i - mx)))
  const denominator = detrended.reduce((s, d) => s + d * d, 0) || 1
  let best = 1
  let bestAcf = 0.3
  const maxLag = Math.min(60, Math.floor(n / 3))
  for (let lag = 2; lag <= maxLag; lag++) {
    let acf = 0
    for (let i = lag; i < n; i++) acf += detrended[i] * detrended[i - lag]
    acf /= denominator
    // a true season is a local peak, not the shoulder of lag 1
    if (acf > bestAcf && lag > 1) {
      best = lag
      bestAcf = acf
    }
  }
  return best
}

type Weights = { alpha: number; beta: number; gamma: number }

/** One pass of additive Holt-Winters. With season 1 it is plain Holt (level and trend). */
function smooth(y: number[], season: number, w: Weights, horizon: number) {
  const n = y.length
  const fitted = new Array<number>(n)
  let level: number
  let trend: number
  const seasonal = new Array<number>(Math.max(1, season)).fill(0)
  if (season > 1 && n >= season * 2) {
    const first = mean(y.slice(0, season))
    const second = mean(y.slice(season, season * 2))
    level = first
    trend = (second - first) / season
    for (let i = 0; i < season; i++) seasonal[i] = y[i] - first
  } else {
    level = y[0]
    trend = n > 1 ? y[1] - y[0] : 0
  }
  for (let t = 0; t < n; t++) {
    const s = season > 1 ? seasonal[t % season] : 0
    fitted[t] = level + trend + s
    const previousLevel = level
    level = w.alpha * (y[t] - s) + (1 - w.alpha) * (level + trend)
    trend = w.beta * (level - previousLevel) + (1 - w.beta) * trend
    if (season > 1) seasonal[t % season] = w.gamma * (y[t] - level) + (1 - w.gamma) * s
  }
  const forecast: number[] = []
  for (let k = 1; k <= horizon; k++) forecast.push(level + trend * k + (season > 1 ? seasonal[(n + k - 1) % season] : 0))
  return { fitted, forecast }
}

function mape(actual: number[], predicted: number[]) {
  let total = 0
  let count = 0
  for (let i = 0; i < actual.length; i++) {
    if (Math.abs(actual[i]) < 1e-9) continue
    total += Math.abs((actual[i] - predicted[i]) / actual[i])
    count++
  }
  return count ? (total / count) * 100 : null
}

/** Tries a small grid of weights on the last fifth of the data and keeps the best. */
function chooseWeights(y: number[], season: number) {
  const cut = Math.max(season * 2, Math.floor(y.length * 0.8))
  const train = y.slice(0, cut)
  const test = y.slice(cut)
  if (test.length < 2) return { alpha: 0.4, beta: 0.05, gamma: 0.3 }
  let best: Weights = { alpha: 0.4, beta: 0.05, gamma: 0.3 }
  let bestError = Infinity
  for (const alpha of [0.1, 0.3, 0.5, 0.7, 0.9])
    for (const beta of [0.01, 0.05, 0.15, 0.3])
      for (const gamma of season > 1 ? [0.1, 0.3, 0.6] : [0]) {
        const w = { alpha, beta, gamma }
        const { forecast } = smooth(train, season, w, test.length)
        const error = Math.sqrt(mean(test.map((v, i) => (v - forecast[i]) ** 2)))
        if (error < bestError) {
          bestError = error
          best = w
        }
      }
  return best
}

/** Where the mean shifts most, if the shift is large next to the noise. */
function changePoint(residualsOrSeries: number[], spread: number) {
  const n = residualsOrSeries.length
  if (n < 16) return null
  const total = residualsOrSeries.reduce((s, v) => s + v, 0)
  let left = 0
  let best = null as null | number
  let bestScore = 0
  for (let t = 4; t < n - 4; t++) {
    left += residualsOrSeries[t - 1]
    const meanLeft = left / t
    const meanRight = (total - left) / (n - t)
    const score = Math.abs(meanLeft - meanRight) * Math.sqrt((t * (n - t)) / n)
    if (score > bestScore) {
      bestScore = score
      best = t
    }
  }
  return bestScore > 3.5 * spread ? best : null
}

export function forecast(y: number[], horizon: number, forcedSeason?: number): Fit {
  const season = forcedSeason && forcedSeason > 1 && y.length >= forcedSeason * 2 ? forcedSeason : forcedSeason === 1 ? 1 : findSeason(y)
  const weights = chooseWeights(y, season)
  const { fitted, forecast: ahead } = smooth(y, season, weights, horizon)
  const residuals = y.map((v, i) => v - fitted[i])
  // the first season of fitted values is a warm-up and is not judged
  const settled = residuals.slice(Math.min(residuals.length - 1, Math.max(season, 2)))
  const spread = madSpread(settled)
  const rmse = Math.sqrt(mean(settled.map(r => r * r)))
  const anomalies = residuals.map((r, i) => (i >= season && Math.abs(r) > 2.8 * spread ? i : -1)).filter(i => i >= 0)
  const widen = (k: number) => spread * Math.sqrt(k) * 1.05
  const lower80 = ahead.map((v, i) => v - 1.28 * widen(i + 1))
  const upper80 = ahead.map((v, i) => v + 1.28 * widen(i + 1))
  const lower95 = ahead.map((v, i) => v - 1.96 * widen(i + 1))
  const upper95 = ahead.map((v, i) => v + 1.96 * widen(i + 1))

  // backtest: how wrong were we on the last fifth, against the laziest honest baseline
  const cut = Math.max(season * 2, Math.floor(y.length * 0.8))
  let backtest: number | null = null
  let naive: number | null = null
  if (y.length - cut >= 2) {
    const test = y.slice(cut)
    const { forecast: held } = smooth(y.slice(0, cut), season, weights, test.length)
    backtest = mape(test, held)
    const lazy = test.map((_, i) => (season > 1 ? y[cut + i - season] : y[cut - 1]))
    naive = mape(test, lazy)
  }
  const tail = residuals.slice(-3)
  const drift = tail.length === 3 && tail.every(r => r > 1.0 * spread)
  return { fitted, forecast: ahead, lower80, upper80, lower95, upper95, residuals, season, ...weights, mape: backtest, naiveMape: naive, rmse, anomalies, changepoint: changePoint(residuals, spread), drift }
}

/** Reads numbers out of whatever was pasted: one per line, comma separated, or a CSV with the value last. */
export function parseSeries(text: string) {
  const values: number[] = []
  const labels: string[] = []
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) continue
    const cells = line.split(/[,;\t]/).map(c => c.trim().replace(/^"|"$/g, ''))
    const last = cells[cells.length - 1]
    const value = Number(last.replace(/[^0-9.eE+-]/g, ''))
    if (!Number.isFinite(value) || last === '') continue
    values.push(value)
    labels.push(cells.length > 1 ? cells[0] : String(values.length))
  }
  return { values: values.slice(0, 2000), labels: labels.slice(0, 2000) }
}
