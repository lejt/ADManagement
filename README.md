# stackadapt-mini-dsp

A small, progressive TypeScript project that models the core of a **DSP (Demand-Side Platform)**: matching advertiser campaigns to real-time bid requests, rate limiting public API clients, and (later) exposing it all through a GraphQL API and an embeddable web SDK.

Built as hands-on interview prep for a Full Stack Engineer (Developer Ecosystem) role in adtech. See [DEVLOG.md](./DEVLOG.md) for the reasoning behind each decision, in chronological order.

---

## Domain in 30 seconds

```
User loads page → Publisher/SSP → Ad Exchange → BidRequest → DSP (this project)
                                                              │
                                     CampaignManager picks the best matching campaign
                                                              │
                                Exchange ← bid (CPM) ←────────┘   highest bid wins → ad shown
```

| Term | Meaning |
|---|---|
| **Advertiser** | DSP client (brand/agency) who owns campaigns |
| **Campaign** | Targeting rules (format, countries) + `bidCpm` + `dailyBudget` + `status` |
| **BidRequest** | One ad slot, one user, one page load. Answered in ~100 ms, then discarded |
| **CPM** | Cost per mille: price per **1,000 impressions** |
| **bidCpm** | Advertiser's **max** price (demand side) |
| **floorCpm** | Publisher's **min** price (supply side) |
| **Match rule** | `status === ACTIVE` && format matches && country targeted && `bidCpm >= floorCpm` → highest `bidCpm` wins |

---

## Tech stack

- Node.js 22, TypeScript 6 (strict, `noUncheckedIndexedAccess`)
- Jest 30 + ts-jest
- pnpm
- _Planned:_ Docker Compose (MySQL 8, Redis 7), GraphQL (Yoga/Apollo) + DataLoader, Webpack

## Getting started

```bash
pnpm install
pnpm test          # run Jest
pnpm test:watch    # watch mode
pnpm typecheck     # tsc --noEmit
```

## Project structure

```
src/
  types.ts              # domain models (Campaign, BidRequest, Micros, ...)
  campaignManager.ts    # CampaignManager (currently naive O(N) baseline)
tests/
  sanity.test.ts        # toolchain smoke test
  campaignManager.test.ts
```

## Key conventions

- **Money = integer micros** (`$1 = 1_000_000`). No floats in comparisons.
- **Countries = ISO 3166-1 alpha-2 strings** (`"CA"`) so `Set`/`Map` compare by value.
- **Domain objects are `readonly`.** Campaign changes go through `CampaignManager` so indexes stay in sync.
- **Time = epoch ms (`number`)**, injectable for deterministic tests.

---

## Roadmap & progress

### Week 1: In-memory core engines
- [x] Project scaffold (pnpm, strict TS, Jest)
- [x] Domain models (`src/types.ts`)
- [x] `CampaignManager`: naive `insert` / `update` / `pause` / `query`
- [ ] `CampaignManager`: inverted index (`Map<string, Set<string>>`) + priority ordering / heap
- [ ] `SlidingWindowRateLimiter`: injectable time, rolling eviction, stale-key cleanup
- [ ] Jest coverage: boundary timestamps, floor ties, paused campaigns, bursts

### Week 2: Persistence, GraphQL API, distributed rate limiting
- [ ] Docker Compose (MySQL 8 + Redis 7)
- [ ] Schema + composite index `(advertiser_id, status, bid_cpm)`, seed data, `EXPLAIN`
- [ ] GraphQL `advertisers → campaigns → dailyStats`, reproduce N+1, fix with DataLoader
- [ ] Redis sorted-set rate limiter (atomic), query depth limit

### Week 3: Async reporting & external widget SDK
- [ ] `requestReport` job state machine in Redis + cursor-paginated `getReport`
- [ ] Vanilla TS widget, Shadow DOM, CORS, < 15 KB gzipped

### Week 4: System design + mocks (no new code)
