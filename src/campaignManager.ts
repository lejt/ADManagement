import type { BidRequest, Campaign } from "./types";

export type CampaignPatch = Partial<
  Pick<Campaign, "name" | "format" | "countries" | "bidCpm" | "dailyBudget" | "status">
>;

/**
 * Naive in-memory CampaignManager (O(N) scan per query).
 * Serves as the correctness baseline before adding inverted indexes.
 */
export class CampaignManager {
  private readonly campaigns: Map<string, Campaign> = new Map();

  insert(campaign: Campaign): void {
    if (this.campaigns.has(campaign.id)) {
      throw new Error(`Campaign "${campaign.id}" already exists`);
    }
    this.campaigns.set(campaign.id, campaign);
  }

  update(id: string, patch: CampaignPatch, now: number = Date.now()): void {
    const existing = this.campaigns.get(id);
    if (!existing) {
      throw new Error(`Campaign "${id}" not found`);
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

    for (const campaign of this.campaigns.values()) {
      if (campaign.status !== "ACTIVE") {
        continue;
      }
      if (campaign.format !== bidRequest.format) {
        continue;
      }
      if (!campaign.countries.has(bidRequest.country)) {
        continue;
      }
      if (campaign.bidCpm < bidRequest.floorCpm) {
        continue;
      }

      if (!best || campaign.bidCpm > best.bidCpm) {
        best = campaign;
      }
    }

    return best;
  }
}
