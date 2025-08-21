import { apiV1Client } from '@/api/clients';
import type { CampaignSearchRequest, CampaignSearchResponse, UpdateCampaignRequest, CreateCampaignApiRequest, Campaign, CreateCampaignValidateRequest } from '../types';

export interface CampaignsApiService {
  searchCampaigns: (request: CampaignSearchRequest) => Promise<CampaignSearchResponse>;
  deleteCampaign: (campaignId: string) => Promise<void>;
  updateCampaign: (campaignId: string, request: UpdateCampaignRequest) => Promise<Campaign>;
  createCampaign: (request: CreateCampaignApiRequest) => Promise<Campaign>;
  pauseCampaign: (campaign: Campaign) => Promise<Campaign>;
  validateCampaign: (request: CreateCampaignValidateRequest) => Promise<void>;
}

// API service for campaign management
export const campaignsApi: CampaignsApiService = {
  searchCampaigns: async (request: CampaignSearchRequest): Promise<CampaignSearchResponse> => {
    const response = await apiV1Client.post('/CentriqCampaign/search', request);
    return response.data;
  },

  deleteCampaign: async (campaignId: string): Promise<void> => {
    const response = await apiV1Client.delete(`/CentriqCampaign/${campaignId}`);
    return response.data;
  },

  updateCampaign: async (campaignId: string, request: UpdateCampaignRequest): Promise<Campaign> => {
    const response = await apiV1Client.put(`/CentriqCampaign/${campaignId}`, request);
    return response.data;
  },

  createCampaign: async (request: CreateCampaignApiRequest): Promise<Campaign> => {
    const response = await apiV1Client.post('/CentriqCampaign/upsert', request);
    return response.data;
  },

  pauseCampaign: async (campaign: Campaign): Promise<Campaign> => {
    // Create the upsert request with the existing campaign data and change status to "Paused"
    const pauseRequest = {
      ...campaign,
      status: 'InActive'
    };

    const response = await apiV1Client.post('/CentriqCampaign/upsert', pauseRequest);
    return response.data;
  },

  validateCampaign: async (request: CreateCampaignValidateRequest): Promise<void> => {
    const response = await apiV1Client.post('/CentriqCampaign/validate', request);
    return response.data;
  },
};