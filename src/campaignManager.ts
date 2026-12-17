import type { AdFormat, BidRequest, Campaign, CountryCode } from "./types";

export type CampaignPatch = Partial<
    Pick<Campaign, "name" | "format" | "countries" | "bidCpm" | "dailyBudget" | "status">
>;

/**
 * In-memory CampaignManager using inverted indexes (formatIndex & countryIndex).
 * Intersects the smaller candidate bucket with O(1) Set lookups in query(),
 * avoiding an O(N) full scan over all campaigns.
 */
export class CampaignManager {
    private readonly campaigns: Map<string, Campaign> = new Map();
    private readonly formatIndex: Map<AdFormat, Set<string>> = new Map();
    private readonly countryIndex: Map<CountryCode, Set<string>> = new Map();

    private removeFormatIndex(campaign: Campaign): void {
        this.formatIndex.get(campaign.format)?.delete(campaign.id);
    }

    private addFormatIndex(campaign: Campaign): void {
        const existingIdx = this.formatIndex.get(campaign.format);

        if (existingIdx) {
            existingIdx.add(campaign.id);
        } else {
            this.formatIndex.set(campaign.format, new Set([campaign.id]));
        }
    }

    private removeCountryIndex(campaign: Campaign): void {
        for (const country of campaign.countries) {
            this.countryIndex.get(country)?.delete(campaign.id);
        }
    }

    private addCountryIndex(campaign: Campaign): void {
        for (const country of campaign.countries) {
            const existingIdx = this.countryIndex.get(country);

            if (existingIdx) {
                existingIdx.add(campaign.id);
            } else {
                this.countryIndex.set(country, new Set([campaign.id]));
            }
        }
    }

    insert(campaign: Campaign): void {
        if (this.campaigns.has(campaign.id)) {
            throw new Error(`Campaign "${campaign.id}" already exists`);
        }

        // create an index of campaigns using its campaign id
        this.campaigns.set(campaign.id, campaign);
        // create an index of campaigns using its format
        this.addFormatIndex(campaign);
        // create an index of campaigns using its country
        this.addCountryIndex(campaign);
    }

    update(id: string, patch: CampaignPatch, now: number = Date.now()): void {
        const existing = this.campaigns.get(id);
        if (!existing) {
            throw new Error(`Campaign "${id}" not found`);
        }

        // clear old index ids in index bucket and update with current ones
        if (patch.countries) {
            this.removeCountryIndex(existing);
            this.addCountryIndex(this.campaigns.get(id)!);
        }

        if (patch.format) {
            this.removeFormatIndex(existing);
            this.addFormatIndex(this.campaigns.get(id)!);
        }

        this.campaigns.set(id, {
            ...existing,
            ...patch,
            updatedAt: now,
        });
    }

    pause(id: string, now: number = Date.now()): void {
        this.update(id, { status: "PAUSED" }, now);
    }

    query(bidRequest: BidRequest): Campaign | undefined {
        let best: Campaign | undefined;

        const formatIndexBucket = this.formatIndex.get(bidRequest.format);
        const countryIndexBucket = this.countryIndex.get(bidRequest.country);
        if (!formatIndexBucket || !countryIndexBucket) {
            return undefined;
        }

        const smallerBucket = formatIndexBucket.size < countryIndexBucket.size ? formatIndexBucket : countryIndexBucket;
        const largerBucket = formatIndexBucket.size < countryIndexBucket.size ? countryIndexBucket : formatIndexBucket;

        // loop through the campaign ids of smaller bucket (map values)
        for (const campaignId of smallerBucket) {
            if (!largerBucket.has(campaignId)) {
                continue;
            }

            const campaign = this.campaigns.get(campaignId);
            if (!campaign || campaign.status !== "ACTIVE") {
                continue;
            }
            if (campaign.bidCpm < bidRequest.floorCpm) {
                continue;
            }

            if (!best || campaign.bidCpm > best.bidCpm) {
                best = campaign;
            }
        }

        // this is the naive approach that loops through all campaigns
        // for (const campaign of this.campaigns.values()) {
        //     if (campaign.status !== "ACTIVE") {
        //         continue;
        //     }
        //     if (campaign.format !== bidRequest.format) {
        //         continue;
        //     }
        //     if (!campaign.countries.has(bidRequest.country)) {
        //         continue;
        //     }
        //     if (campaign.bidCpm < bidRequest.floorCpm) {
        //         continue;
        //     }

        //     if (!best || campaign.bidCpm > best.bidCpm) {
        //         best = campaign;
        //     }
        // }

        return best;
    }
}
