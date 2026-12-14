// BidRequest - one ad slot, shown to one user, on one page load
// Campaign   - defined by an advertiser: targeting rules + bid + budget.
// CPM        - cost per mille (per 1,000 impressions). Both bids and floors are quoted in CPM.

// Micros     - is equal to millionths of a dollar, used because floating point numbers are not precise
// Example: $3.10 CPM = 3_100_000 micros

export type Micros = number;

export type CountryCode = string;

export type AdFormat = "VIDEO" | "AUDIO" | "DISPLAY";

export type CampaignStatus = "ACTIVE" | "PAUSED" | "ARCHIVED";

export type EpochMs = number;

export interface Advertiser {
    readonly id: string;
    readonly name: string;
}

export interface Country {
    readonly code: CountryCode;
    readonly name: string;
}

/**
 * Demand side: what the advertiser is willing to buy.
 * Fully readonly: changes go through CampaignManager (which replaces the object
 * and keeps its indexes in sync), never by mutating a campaign in place.
 */
export interface Campaign {
    readonly id: string;
    readonly advertiserId: string;
    readonly name: string;
    readonly format: AdFormat;
    readonly countries: ReadonlySet<CountryCode>;
    readonly bidCpm: Micros; // max the advertiser will pay per 1,000 impressions
    readonly dailyBudget: Micros;
    readonly status: CampaignStatus;
    readonly createdAt: EpochMs;
    readonly updatedAt: EpochMs;
}

/**
 * Supply side: one impression for sale. Created, answered, discarded. Never updated.
 */
export interface BidRequest {
    readonly id: string;
    readonly format: AdFormat;
    readonly country: CountryCode; // one user -> one country
    readonly floorCpm: Micros; // min the publisher will accept per 1,000 impressions
    readonly timestamp: EpochMs;
}
