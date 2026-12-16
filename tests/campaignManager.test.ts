import { CampaignManager } from "../src/campaignManager";
import type { BidRequest, Campaign } from "../src/types";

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

const bidRequest = (overrides: Partial<BidRequest> = {}): BidRequest => ({
  id: "r1",
  format: "VIDEO",
  country: "CA",
  floorCpm: 2_000_000,
  timestamp: 0,
  ...overrides,
});

describe("CampaignManager (naive)", () => {
  it("returns the only matching campaign", () => {
    const manager = new CampaignManager();
    manager.insert(campaign({ id: "A" }));

    const result = manager.query(bidRequest());
    expect(result?.id).toBe("A");
  });

  it("returns the highest-bidding matching campaign", () => {
    const manager = new CampaignManager();
    manager.insert(campaign({ id: "low", bidCpm: 2_500_000 }));
    manager.insert(campaign({ id: "high", bidCpm: 5_000_000 }));
    manager.insert(campaign({ id: "mid", bidCpm: 3_500_000 }));

    const result = manager.query(bidRequest({ floorCpm: 2_000_000 }));
    expect(result?.id).toBe("high");
  });

  it("matches when bidCpm is exactly equal to floorCpm", () => {
    const manager = new CampaignManager();
    manager.insert(campaign({ id: "exact", bidCpm: 2_000_000 }));

    const result = manager.query(bidRequest({ floorCpm: 2_000_000 }));
    expect(result?.id).toBe("exact");
  });

  it("skips campaigns below floorCpm, wrong format, wrong country, or non-ACTIVE status", () => {
    const manager = new CampaignManager();
    manager.insert(campaign({ id: "too-low", bidCpm: 1_999_999 }));
    manager.insert(campaign({ id: "wrong-format", format: "DISPLAY", bidCpm: 9_000_000 }));
    manager.insert(campaign({ id: "wrong-country", countries: new Set(["US"]), bidCpm: 9_000_000 }));
    manager.insert(campaign({ id: "paused", status: "PAUSED", bidCpm: 9_000_000 }));
    manager.insert(campaign({ id: "archived", status: "ARCHIVED", bidCpm: 9_000_000 }));

    expect(manager.query(bidRequest())).toBeUndefined();
  });

  it("respects pause() and update() on existing campaigns", () => {
    const manager = new CampaignManager();
    manager.insert(campaign({ id: "A", bidCpm: 3_000_000 }));
    manager.insert(campaign({ id: "B", bidCpm: 2_500_000 }));

    expect(manager.query(bidRequest())?.id).toBe("A");

    manager.pause("A", 100);
    expect(manager.query(bidRequest())?.id).toBe("B");

    manager.update("A", { status: "ACTIVE", bidCpm: 4_000_000 }, 200);
    const winner = manager.query(bidRequest());
    expect(winner?.id).toBe("A");
    expect(winner?.updatedAt).toBe(200);
  });

  it("throws on duplicate insert or updating a missing campaign", () => {
    const manager = new CampaignManager();
    manager.insert(campaign({ id: "A" }));

    expect(() => manager.insert(campaign({ id: "A" }))).toThrow();
    expect(() => manager.update("missing", { bidCpm: 1_000_000 })).toThrow();
  });
});
