# Dev Log

Chronological record of coding decisions: what was decided, why, and what was rejected. Newest entries at the bottom.

---

## 2026-12-14 (Week 1, Day 1)

### 1. Project scaffold
**Decision:** pnpm + TypeScript (strict) + Jest via `ts-jest`, tests in `tests/`, source in `src/`.

- `tsconfig.json` enables `strict`, plus `noUncheckedIndexedAccess`, so `map.get(k)` and `arr[i]` are typed `T | undefined`. This forces explicit handling of missing keys, which matters for index/Map-heavy code like `CampaignManager` and the rate limiter.
- `module: CommonJS` + `moduleResolution: bundler`: TS 6 allows this combo; CommonJS keeps Jest/ts-jest simple (no ESM config).
- Scripts: `test`, `test:watch`, `typecheck`.
- A dummy `sanity.test.ts` confirms the toolchain before writing real code.

### 2. Understanding the domain (before modeling it)
Initial mental model: a bid request = "a site offers ad space for 3 months at price X".
**Corrected to:** a bid request is **one impression** (one slot, one user, one page load) auctioned in real time (~100 ms). DSPs receive billions per day.

Consequences for the design:
- `CampaignManager.query()` is on the hot path, so it must be fast. This is what motivates inverted indexes and heaps later.
- A `BidRequest` is ephemeral: created, answered, discarded. No `updatedAt`, no `status`.
- Long-term inventory deals ("programmatic guaranteed") exist but are out of scope.

Also clarified: **CPM = cost per mille** (per 1,000 impressions), not "clicks per minute". CPC is cost per click.

### 3. Domain models (`src/types.ts`)

**3a. One price per side.**
First draft had a floor on both `Campaign` and `BidRequest`, leaving nothing to rank by.
→ `Campaign.bidCpm` (advertiser's max) and `BidRequest.floorCpm` (publisher's min). Match when `bidCpm >= floorCpm`; highest `bidCpm` wins.

**3b. Countries as string codes, not objects.**
First draft used `Set<Country>` where `Country` was an object. `Set`/`Map` compare objects by **reference**:
```
new Set([{ id: "CA" }]).has({ id: "CA" })  // false
new Set(["CA"]).has("CA")                  // true
```
→ `type CountryCode = string` (ISO 3166-1 alpha-2). `Country` object kept only as display/reference data. This also makes codes usable as inverted-index keys.

**3c. Cardinality: campaign targets many countries, request comes from one.**
→ `Campaign.countries: ReadonlySet<CountryCode>`, `BidRequest.country: CountryCode`.

**3d. Status as a union.**
`status: string` allows typos like `"actve"` that silently break filtering.
→ `type CampaignStatus = "ACTIVE" | "PAUSED" | "ARCHIVED"`. `ARCHIVED` acts as a soft delete.

**3e. Money as integer micros.**
Floats can make an exact tie fail:
```
const floor = 0.1 + 0.2;   // 0.30000000000000004
0.3 >= floor               // false: a bid equal to the floor gets rejected
```
(Note: an earlier claim that `0.1 + 0.2 >= 0.3` is false was wrong; it's true. The failure is in the other direction, shown above.)
→ `type Micros = number`, `$1 = 1_000_000`. Integer comparisons are exact; convert to dollars only at the edges (API, display). Industry-standard (e.g. Google Ads uses micros).
- _Rejected:_ raw float dollars (tie bugs); decimal library (overkill for Week 1, adds a dependency).
- _Open:_ how this maps to MySQL `DECIMAL` in Week 2.

**3f. Readonly domain objects.**
The upcoming inverted index will copy `format`, `countries`, and `bidCpm`. In-place mutation (`campaign.countries.add("US")`) would desync the index silently.
→ All fields `readonly`, `countries` is `ReadonlySet`. Changes must go through `CampaignManager`, which replaces the object and updates indexes together.

**3g. Simplifications (deliberate).**
- One `format` per campaign → each campaign lives in exactly one format bucket.
- `dailyBudget` field exists now; spend tracking/pacing comes later.
- Creatives (actual ad assets) omitted for Week 1.
- Time as `EpochMs` (number) for injectable, deterministic tests.

### Next
- Write failing tests in `tests/campaignManager.test.ts`: highest matching bid wins, paused campaign skipped, `bidCpm === floorCpm` matches, no-match return value.
- Implement naive `CampaignManager` to pass them.

---

## 2026-12-17 (Week 1, Day 2)

### 4. Naive `CampaignManager` (`src/campaignManager.ts`)
**Decision:** Start with a `Map<string, Campaign>` and an `O(N)` linear scan in `query()`, plus `insert()`, `update(id, patch, now?)`, and `pause(id, now?)`.

- **`insert()` throws on duplicate IDs** rather than silently ignoring or overwriting.
- **`update()` uses `Partial<Pick<Campaign, ...>>`** (`CampaignPatch`) so callers can update editable fields (`status`, `bidCpm`, `countries`, `format`, `dailyBudget`, `name`) via object spread (`{ ...existing, ...patch, updatedAt: now }`) without mutating `readonly` objects or overwriting immutable fields (`id`, `advertiserId`, `createdAt`).
- **`query()` checks:** `status === "ACTIVE"`, `format === bidRequest.format`, `countries.has(bidRequest.country)`, and `bidCpm >= floorCpm` (exact floor ties match). Tracks `best` across all campaigns and returns `undefined` if none match.
- **Complexity & trade-offs:** `insert` and `update` are `O(1)` average; `query` is `O(N)`. Ties currently go to the earliest-inserted campaign (`>` check); a real DSP would break ties randomly or by pacing/remaining budget.
- **Note for next phase:** `ReadonlySet` is a compile-time guard only — if a caller mutates the original `Set` passed to `insert()`, the inverted index will desync unless we defensively copy `new Set(campaign.countries)` on write.

### Next
- Optimize `CampaignManager` with an inverted index (`Map<string, Set<string>>`) and priority ordering / heap, while keeping all existing tests passing.
