# Warcraft Logs Dashboard

Warcraft Logs character and raid dashboard, backed by an Express + TypeScript API that reads
public data from the Warcraft Logs v2 GraphQL API using server-side client credentials.

## Setup

Create a `.env` file in the project root:

```
WCL_CLIENT_ID=your_client_id
WCL_CLIENT_SECRET=your_client_secret
PORT=3000
```

Get your credentials at https://www.warcraftlogs.com/api/clients  
(Use a confidential client. Redirect URI can be a dummy like `https://google.com`.)

Install dependencies and start the API and dashboard together:

```bash
npm install
npm run dev
```

Open the dashboard at http://127.0.0.1:5173. The Vite development server proxies API requests
to the backend at http://127.0.0.1:3000. Set `PORT` in `.env` to change the backend port.

Create a production frontend bundle with:

```bash
npm run build
```

Run the route tests with:

```bash
npm test
```

Examples
```
GET http://localhost:3000/api/rate-limit
GET http://localhost:3000/api/report/YOUR_REPORT_CODE
GET http://localhost:3000/api/character?name=sueldh&server=stormrage&region=US
GET http://localhost:3000/api/character/recent-reports?name=sueldh&server=stormrage&region=US&limit=20
GET http://localhost:3000/api/character/encounter-attempts?name=sueldh&server=stormrage&region=US&encounterID=3492&difficulty=5
GET http://localhost:3000/api/character/attempt-details?reportCode=REPORT_CODE&fightID=12&characterName=sueldh&server=stormrage
GET http://localhost:3000/api/character/attempt-comparison?reportCode=REPORT_CODE&fightID=12&characterName=sueldh&server=stormrage
GET http://localhost:3000/api/character/pull-comparison?reportCode=CURRENT_REPORT&fightID=12&referenceReportCode=EARLIER_REPORT&referenceFightID=8&characterName=sueldh&server=stormrage
GET http://localhost:3000/api/expansions
GET http://localhost:3000/api/expansions/latest/zones
GET http://localhost:3000/api/expansions/latest/raids
GET http://localhost:3000/api/raids/latest
GET http://localhost:3000/api/expansions/EXPANSION_ID/zones
GET http://localhost:3000/api/encounter/ID/rankings?className=Mage&specName=Fire&difficulty=5
```

Use `/api/expansions/latest/zones` to get zones, encounters, difficulties, and supported
raid sizes for the highest-ID expansion, or `/api/expansions` and
`/api/expansions/:expansionID/zones` to let users choose a different expansion.
Warcraft Logs does not directly mark one zone as the current raid.
`/api/expansions/latest/raids` returns a filtered version of the latest expansion catalog,
excluding PTR, beta, combined-raid, and non-raid zones for a boss selector.
`/api/raids/latest` returns the highest-ID raid from that filtered catalog and its bosses.
Use a selected boss's encounter ID with `/api/encounter/:encounterID/rankings` to fetch its
rankings on demand, passing the player's class, spec, and difficulty. This avoids fetching
rankings for bosses the player has not selected.

Encounter rankings return DPS parses for the requested class. `specName`, `difficulty`,
`page`, and `raidSize` are optional. `raidSize` filters rankings by raid group size; it
does not limit how many rankings are returned. Encounter IDs, supported class/spec names,
difficulties, and raid sizes come from Warcraft Logs.

Use `/api/character/encounter-attempts` to look up a character's recent attempts for an
encounter. It requires `name`, `server`, and `encounterID`; `region` defaults to `US`,
`difficulty` is optional, and pagination supports `page` and `limit` (1-25). The response
includes report codes and fight IDs for choosing an attempt to compare.
Use `/api/character/attempt-details` with a selected attempt's report code and fight ID to
retrieve fight metadata and Warcraft Logs player details for that fight. Add
`characterName` and `server` together to also get that character's class and spec for the
specific attempt; use that spec when querying rankings. Without those parameters,
`player` and `characterFound` are `null`; inspect `playerDetails` directly.

Use `/api/character/attempt-comparison` to compare a selected fight with up to 10 top-ranked
logs for the same encounter, difficulty, class, and spec. It reports damage done and taken
per second, casts per minute, damage share, and damage per cast for each ability. Ability rows
are sorted by the largest DPS shortfall versus the benchmark median. Metrics are normalized
by fight duration, and `benchmark.sampleSize` shows how many ranked logs could be matched.
Warcraft Logs does not permit raid-size filters for flexibly-sized raid zones, so the response
includes the selected and benchmark logs' observed roster sizes instead.
The response's `talentComparison` compares the selected player's talents with picks in the
matched benchmark logs. `commonBenchmarkTalentsNotSelected` lists talents used in at least
half of those logs but absent from the selected build; these are observations, not talent
recommendations. Talent comparison is marked unavailable when combatant talent data is
missing. WCL's `talentTree` contains talent and node IDs rather than display names, so these
entries expose IDs and ranks; `name` is null when no talent name is included in the log data.
Talent alternatives are compared by node ID so a different choice in the same node is not
incorrectly reported as an entirely missing talent; `playerSelected[].benchmark` includes
both the exact talent pick rate and the node pick rate.

Use `/api/character/pull-comparison` to compare two of the character's own fights. Provide
`reportCode`, `fightID`, `referenceReportCode`, `referenceFightID`, `characterName`, and
`server`. Both fights must be for the same encounter and difficulty. The response includes
duration-normalized damage, damage taken, casts, and per-ability changes.
