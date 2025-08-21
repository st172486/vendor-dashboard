import { apiV1Client } from '@/api/clients';
import type { CampaignStatsRequest, CampaignStatsResponse } from '../types';

export interface CampaignStatsApiService {
  getCampaignStats: (request: CampaignStatsRequest) => Promise<CampaignStatsResponse>;
}

// API service for campaign stats
export const campaignStatsApi: CampaignStatsApiService = {
  getCampaignStats: async (request: CampaignStatsRequest): Promise<CampaignStatsResponse> => {
    const response = await apiV1Client.post('/ProgrammaticStats/campaignstats', request);
    return response.data;
  },
};