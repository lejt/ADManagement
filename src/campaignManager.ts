import { BidRequest, Campaign } from "./types";

// naive method
export class CampaignManager {
    private campaigns: Map<string, Campaign> = new Map();

    // add campaign to list
    insert(campaign: Campaign): void {
        if (this.campaigns.has(campaign.id)) return;
        this.campaigns.set(campaign.id, campaign);
    }

    // return best matching campaign or undefined
    query(bidRequest: BidRequest): Campaign | undefined {
        let bestMatchingCampaign: Campaign | undefined;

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
            if (campaign.bidCpm <= bidRequest.floorCpm) {
                continue;
            }

            //if bestMatchingCampaign doesn't exist, or current campaign has higher bidCpm than bestMatchingCampaign
            if (!bestMatchingCampaign || campaign.bidCpm > bestMatchingCampaign.bidCpm) {
                bestMatchingCampaign = campaign;
            }
        }

        return bestMatchingCampaign;
    }
}