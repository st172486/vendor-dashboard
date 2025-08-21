import React from 'react';
import { Button } from '@/components/ui/button';
import { Edit } from 'lucide-react';
import { Pipeline } from '@/components/pipeline';
import type { PipelineStep } from '@/components/pipeline';
import { useQueryClient } from '@tanstack/react-query';
import { useClients } from '@/features/client-management/hooks/useClients';

interface CampaignRule {
  field?: string;
  operator?: string;
  value?: string;
  logicOperator?: 'and' | 'or';
}

interface CampaignContainer {
  id: string;
  name: string;
  logicOperator?: 'and' | 'or';
  jobRules?: CampaignRule[];
}

interface CampaignReviewProps {
  campaignData?: {
    campaignName: string;
    client: string;
    startDate: string;
    endDate?: string;
    budget: number;
    budgetType?: string;
    threshold: number;
    goals: string[];
    benchmarkValues: Record<string, number>;
    rules?: CampaignContainer[];
    publishers?: string[];
    currencyCode?: string; // Added currency code
  };
  onSubmit?: () => void;
  onBack?: (campaignId?: string) => void;
  onEdit?: (campaignId?: string) => void;
  isSubmitting?: boolean;
}

export const CampaignReview: React.FC<CampaignReviewProps> = ({
  campaignData = {
    campaignName: "GlobalTech Q3 Software Hiring Drive",
    client: "GlobalTech Solutions",
    startDate: "July 1, 2023",
    endDate: "September 30, 2023",
    budget: 5000,
    budgetType: "Budget Type",
    threshold: 80,
    goals: ["Expected CPAs", "Expected CPCs"],
    benchmarkValues: {
      cpa: 5,
      cpc: 0.19
    },
    rules: [],
    publishers: ["GoCentriQ Publishers"]
  },
  onSubmit,
  onBack,
  onEdit,
  isSubmitting
}) => {
  let existingCampaignId: string | undefined;
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    existingCampaignId = params.get('campaignId') || undefined;
  }
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: campaignData.currencyCode || 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return dateString;
  };

  // Pipeline steps configuration - step 3 is now active (Review & Submit)
  const pipelineSteps: PipelineStep[] = [
    { id: 1, label: 'Client & Data Source', isActive: false, isCompleted: true },
    { id: 2, label: 'Campaign Setup', isActive: false, isCompleted: true },
    { id: 3, label: 'Review & Submit', isActive: true, isCompleted: false }
  ];

  // Get clients data to find client ID from client name
  const { data: clientsResponse } = useClients();
  const clients = clientsResponse?.clients || [];

  // Find client ID from client name
  const clientId = clients.find(client => client.name === campaignData.client)?.id;

  // Get matched jobs count from query - now passing client ID
  const queryClient = useQueryClient();
  const matchedJobsData = queryClient.getQueryData(['matched-jobs', clientId]);
  const matchedJobsCount =
    matchedJobsData && typeof matchedJobsData === 'object' && 'count' in matchedJobsData
      ? (matchedJobsData as { count: number }).count
      : 0;


  return (
    <div className="border border-gray-200 rounded-lg">
      <div className="min-h-screen bg-gray-100 flex flex-col">
        {/* Pipeline Progress */}
        <Pipeline steps={pipelineSteps} />

        {/* Main Content */}
        <div className="flex-1 bg-gray-50 p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto w-full">
            {/* Main Campaign Card */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden w-full">
              {/* Header section */}
              <div className="p-4 sm:p-6 border-b border-gray-200">
                <h1 className="font-semibold text-gray-900 mb-2 text-left text-xl sm:text-2xl lg:text-3xl">
                  Review the Campaign
                </h1>
                <p className="text-gray-600 text-left text-sm sm:text-base max-w-3xl">
                  Review all your campaign details below. Your campaign will be sent to a GoCentriQ Campaign Manager for final review and launch.
                </p>
              </div>

              {/* Campaign Details Section */}
              <div className="p-6">
                {/* All sections wrapped in a common border */}
                <div className="border border-gray-200 rounded-lg">
                  {/* Client Info Header - Full Width */}
                  <div className="flex items-center justify-between border-b" style={{ backgroundColor: '#E0E0E0', borderColor: '#E0E0E0', padding: '9px' }}>
                    <div className="flex items-center gap-3">
                      <h2 className="font-semibold text-gray-900" style={{ fontSize: '24px' }}>{campaignData.client}</h2>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-blue-600 flex items-center gap-2 cursor-pointer"
                      style={{ fontSize: '14px', backgroundColor: '#E0E0E0' }}
                      onClick={() => onEdit && onEdit(existingCampaignId)}
                    >
                      <Edit className="w-4 h-4" />
                      Edit Campaign Details
                    </Button>
                  </div>

                  {/* Two columns wrapped in separate div */}
                  <div className="p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      {/* Left Column */}
                      <div className="space-y-6 text-left">
                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-2">Campaign Name:</h3>
                          <p className="text-gray-900 font-medium">{campaignData.campaignName}</p>
                        </div>

                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-2">Campaign Duration:</h3>
                          <p className="text-gray-900">{formatDate(campaignData.startDate)} - {campaignData.endDate ? formatDate(campaignData.endDate) : 'Ongoing (No end date set)'}</p>
                        </div>

                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-2">Campaign Budget:</h3>
                          <p className="text-gray-900">{formatCurrency(campaignData.budget)}</p>
                        </div>

                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-2">Budget Type:</h3>
                          <p className="text-gray-900">{campaignData.budgetType}</p>
                        </div>

                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-2">Campaign Goals:</h3>
                          <p className="text-gray-900">{campaignData.goals.join(', ')}</p>
                        </div>

                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-2">Targets:</h3>
                          <p className="text-gray-900">
                            {Object.entries(campaignData.benchmarkValues).map(([key, value], index, array) => {
                              const displayNames: Record<string, string> = {
                                cpa: 'CPA',
                                cpc: 'CPC',
                                cpl: 'CPL',
                                cpm: 'CPM',
                                ctr: 'CTR',
                                cvr: 'CVR',
                                qualifiedApplications: 'Qualified Applications',
                                conversionsToHire: 'Conversions to Hire'
                              };
                              const displayName = displayNames[key] || key.toUpperCase();
                              const isLast = index === array.length - 1;
                              return (
                                <span key={key}>
                                  {displayName} - {formatCurrency(value)}{!isLast ? ', ' : ''}
                                </span>
                              );
                            })}
                          </p>
                        </div>
                      </div>

                      {/* Right Column */}
                      <div className="space-y-6 text-left">
                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-3">Rules Applied:</h3>
                          <div className="space-y-4">
                            <div className="text-gray-900">
                              {clientId ? (
                                <p>{matchedJobsCount} job matches found based on your current rules.</p>
                              ) : (
                                <p className="text-gray-500">
                                  Loading job matches...
                                  {campaignData.client && ' (Looking up client details)'}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-2">Selected Publishers:</h3>
                          <p className="text-gray-900">GoCentriQ Publishers</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-4">
                <Button
                  variant="outline"
                  onClick={() => onBack && onBack(existingCampaignId)}
                  className="px-6 py-2 text-blue-600 border-blue-600 bg-white hover:bg-blue-50 cursor-pointer"
                >
                  Back
                </Button>
                <Button
                  onClick={onSubmit}
                  className="px-8 py-2 bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 cursor-pointer"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <svg className="animate-spin h-4 w-4 mr-3" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v16a8 8 0 01-8-8z"></path>
                    </svg>
                  ) : null}
                  Submit Request
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};