export interface Character {
  id: number
  name: string
  classID: number
  level: number
  server: { name: string; region: { name: string } }
  guilds: { name: string }[]
}

export interface Fight {
  id: number
  name: string
  startTime: number
  endTime: number
  encounterID: number
  difficulty: number
  kill: boolean
  fightPercentage?: number
}

export interface Report {
  code: string
  title: string
  startTime: number
  endTime: number
  fights: Fight[]
}

export interface Raid {
  id: number
  name: string
  difficulties: { id: number; name: string; sizes: number[] }[]
  encounters: { id: number; name: string }[]
}

export interface RaidCatalog {
  id: number
  name: string
  zones: Raid[] | null
}

export interface Attempt {
  report: { code: string; title: string; startTime: number; endTime: number }
  fight: Fight
}

export interface AttemptsResponse {
  pagination: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
    hasMorePages: boolean
  } | null
  attempts: Attempt[]
}

export interface AbilityComparison {
  id: string
  name: string
  damageDone: {
    damagePerSecond: number
    benchmarkMedian: number
    delta: number
  }
  damageShare: {
    percent: number
    benchmarkMedian: number
    deltaPercentagePoints: number
  }
  damageTaken: {
    damageTakenPerSecond: number
    benchmarkMedian: number
    delta: number
  }
  casts: { perMinute: number; benchmarkMedian: number; delta: number }
}

export interface Comparison {
  report: { code: string; title: string }
  fight: { id: number; name: string; encounterID: number; difficulty: number; durationMs: number }
  player: { name: string; class: string; spec: string; server: string }
  benchmark: {
    sampleSize: number
    topLogs: {
      name: string
      server: string
      reportCode: string
      fightID: number
      rankingDps: number | null
      rankPercent: number | null
    }[]
  }
  summary: {
    damageDone: { damagePerSecond: number; benchmarkMedian: number; delta: number }
    damageTaken: { damageTakenPerSecond: number; benchmarkMedian: number; delta: number }
    casts: { perMinute: number; benchmarkMedian: number; delta: number }
  }
  abilities: AbilityComparison[]
  talentComparison: {
    available: boolean
    reason: string | null
    benchmarkSampleSize: number
    commonBenchmarkTalentsNotSelected: {
      id: string
      name: string | null
      pickRate: number
    }[]
  }
}

export interface PersonalPullComparison {
  current: {
    report: { code: string; title: string }
    fight: Fight & { durationMs: number }
    player: { name: string; class: string | undefined; spec: string | null; server: string | undefined }
    summary: {
      damageDone: { total: number; perSecond: number }
      damageTaken: { total: number; perSecond: number }
      casts: { total: number; perMinute: number }
    }
  }
  reference: {
    report: { code: string; title: string }
    fight: Fight & { durationMs: number }
    summary: {
      damageDone: { total: number; perSecond: number }
      damageTaken: { total: number; perSecond: number }
      casts: { total: number; perMinute: number }
    }
  }
  delta: {
    damagePerSecond: number
    damageTakenPerSecond: number
    castsPerMinute: number
  }
  abilities: {
    id: string
    name: string
    current: {
      damagePerSecond: number
      damageTakenPerSecond: number
      castsPerMinute: number
      damageSharePercent: number
    }
    reference: {
      damagePerSecond: number
      damageTakenPerSecond: number
      castsPerMinute: number
      damageSharePercent: number
    }
    delta: {
      damagePerSecond: number
      damageTakenPerSecond: number
      castsPerMinute: number
      damageSharePercentagePoints: number
    }
  }[]
}

async function request<T>(url: string): Promise<T> {
  const response = await fetch(url)
  const result: unknown = await response.json()

  if (!response.ok) {
    const message =
      typeof result === 'object' &&
      result !== null &&
      'error' in result &&
      typeof result.error === 'string'
        ? result.error
        : `Request failed (${response.status})`
    throw new Error(message)
  }

  return result as T
}

function queryString(values: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) params.set(key, String(value))
  }
  return params.toString()
}

export const api = {
  character(name: string, server: string, region: string) {
    return request<Character | null>(
      `/api/character?${queryString({ name, server, region })}`
    )
  },
  recentReports(name: string, server: string, region: string) {
    return request<Report[]>(
      `/api/character/recent-reports?${queryString({ name, server, region, limit: 10 })}`
    )
  },
  latestRaids() {
    return request<RaidCatalog>('/api/expansions/latest/raids')
  },
  encounterAttempts(
    name: string,
    server: string,
    region: string,
    encounterID: number,
    difficulty: number
  ) {
    return request<AttemptsResponse>(
      `/api/character/encounter-attempts?${queryString({
        name,
        server,
        region,
        encounterID,
        difficulty,
        limit: 10,
      })}`
    )
  },
  compare(reportCode: string, fightID: number, characterName: string, server: string) {
    return request<Comparison>(
      `/api/character/attempt-comparison?${queryString({
        reportCode,
        fightID,
        characterName,
        server,
      })}`
    )
  },
  comparePulls(
    reportCode: string,
    fightID: number,
    referenceReportCode: string,
    referenceFightID: number,
    characterName: string,
    server: string
  ) {
    return request<PersonalPullComparison>(
      `/api/character/pull-comparison?${queryString({
        reportCode,
        fightID,
        referenceReportCode,
        referenceFightID,
        characterName,
        server,
      })}`
    )
  },
}
