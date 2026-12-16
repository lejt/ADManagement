import { CampaignManager } from "../src/campaignManager";
import type { Campaign } from "../src/types";

const campaign = (overrides: Partial<Campaign>): Campaign => ({
    id: "c1",
    advertiserId: "adv1",
    name: "Test",
    format: "VIDEO",
    countries: new Set(["CA"]),
    bidCpm: 3_000_000,
    dailyBudget: 100_000_000,
    status: "ACTIVE",
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
});

it("returns the only matching campaign", () => {
    const manager = new CampaignManager();
    manager.insert(campaign({ id: "A" }));

    const result = manager.query({
        id: "r1", format: "VIDEO", country: "CA", floorCpm: 2_000_000, timestamp: 0,
    });

    expect(result?.id).toBe("A");
});