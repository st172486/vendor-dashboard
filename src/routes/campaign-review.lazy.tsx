import type { CampaignSetupFormData, CreateCampaignApiRequest, CampaignRule } from '@/features/campaigns/types'
import { createLazyFileRoute, useNavigate, useSearch } from '@tanstack/react-router'
import { CampaignReview } from '../features/campaigns/components/CampaignReview'
import type { GetClientsResponse } from '@/features/client-management/types'
import { useFormState } from '@/contexts/FormStateContext'
import { useCreateCampaign, useCampaign } from '@/features/campaigns/hooks/useCampaigns'
import { useClients } from '@/features/client-management/hooks/useClients'
import { useState } from 'react'
import { showCampaignErrorToast } from '@/lib/toast'
import { useQueryClient } from '@tanstack/react-query'

type SearchParams = {
  campaignId?: string
}

function CampaignReviewComponent() {
  const { formState, clearFormState } = useFormState()
  const createCampaignMutation = useCreateCampaign()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Get campaignId from URL search params
  const searchParams = useSearch({ strict: false }) as SearchParams
  const campaignId = searchParams.campaignId || '';

  // Call useCampaign hook to get fresh campaign data if campaignId exists
  const { refetch: refetchCampaign } = useCampaign(campaignId)

  // Fetch clients data to get client ID
  const { data: clientsResponse } = useClients()

  // Get campaign data from form state context
  const campaignFormData = formState.campaignData as CampaignSetupFormData | null

  // Transform form data to match CampaignReview props
  const campaignData = campaignFormData ? {
    campaignName: campaignFormData.campaignName || "GlobalTech Q3 Software Hiring Drive",
    client: campaignFormData.client || "GlobalTech Solutions",
    startDate: campaignFormData.campaignStartDate ?
      new Date(campaignFormData.campaignStartDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) : "July 1, 2023",
    endDate: campaignFormData.campaignEndDate && !campaignFormData.runIndefinitely ?
      new Date(campaignFormData.campaignEndDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }) : undefined,
    budget: campaignFormData.totalCampaignBudget || 5000,
    threshold: campaignFormData.budgetThreshold || 80,
    goals: campaignFormData.campaignGoals || ["Expected CPAs", "Expected CPCs"],
    benchmarkValues: (() => {
      const values: Record<string, number> = {};
      if (campaignFormData.benchmarkValues?.cpa !== undefined && campaignFormData.benchmarkValues.cpa !== null) {
        values.cpa = campaignFormData.benchmarkValues.cpa;
      }
      if (campaignFormData.benchmarkValues?.cpc !== undefined && campaignFormData.benchmarkValues.cpc !== null) {
        values.cpc = campaignFormData.benchmarkValues.cpc;
      }
      if (campaignFormData.benchmarkValues?.cpl !== undefined && campaignFormData.benchmarkValues.cpl !== null) {
        values.cpl = campaignFormData.benchmarkValues.cpl;
      }
      if (campaignFormData.benchmarkValues?.cpm !== undefined && campaignFormData.benchmarkValues.cpm !== null) {
        values.cpm = campaignFormData.benchmarkValues.cpm;
      }
      if (campaignFormData.benchmarkValues?.ctr !== undefined && campaignFormData.benchmarkValues.ctr !== null) {
        values.ctr = campaignFormData.benchmarkValues.ctr;
      }
      if (campaignFormData.benchmarkValues?.cvr !== undefined && campaignFormData.benchmarkValues.cvr !== null) {
        values.cvr = campaignFormData.benchmarkValues.cvr;
      }
      if (campaignFormData.benchmarkValues?.qualifiedApplications !== undefined && campaignFormData.benchmarkValues.qualifiedApplications !== null) {
        values.qualifiedApplications = campaignFormData.benchmarkValues.qualifiedApplications;
      }
      if (campaignFormData.benchmarkValues?.conversionsToHire !== undefined && campaignFormData.benchmarkValues.conversionsToHire !== null) {
        values.conversionsToHire = campaignFormData.benchmarkValues.conversionsToHire;
      }
      return values;
    })(),
    rules: campaignFormData.containers || [],
    publishers: ["GoCentriQ Publishers"],
    currencyCode: campaignFormData.currencyCode || 'USD', // Default to USD if not set 
    budgetType: campaignFormData.budgetType || 'Monthly'
  } : undefined

  const handleSubmit = async () => {
    if (!campaignFormData) return;
    setIsSubmitting(true);
    try {
      // Transform form data to API request format with cache access
      const apiRequest = transformFormDataToApiRequest(campaignFormData, clientsResponse);

      // Make the API call using the mutation
      await createCampaignMutation.mutateAsync(apiRequest);


      // Clear form state after successful submission
      clearFormState();

      // Manually trigger a fresh fetch of the campaign data after successful submission
      if (campaignId && refetchCampaign) {
        await refetchCampaign();
      }

      // Invalidate campaigns cache - this will trigger automatic refetch when component queries
      queryClient.invalidateQueries({ queryKey: ['campaign'] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['campaignStats'] });


      // Navigate to dashboard - the invalidated queries will automatically refetch fresh data
      navigate({ to: '/campaign' });

    } catch (error) {
      console.error('Error submitting campaign:', error);
      showCampaignErrorToast('submitCampaign');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = (campaignId?: string) => {
    // Navigate back to campaign setup - data is already in form state
    if (campaignId) {
      navigate({ to: '/campaign-setup', search: { campaignId } });
    } else {
      navigate({ to: '/campaign-setup' });
    }
  }

  const handleEdit = (campaignId?: string) => {

    // Navigate back to campaign setup - data is already in form state
    if (campaignId) {
      navigate({ to: '/campaign-setup', search: { campaignId } });
    } else {
      navigate({ to: '/campaign-setup' });
    }
  }

  return (
    <CampaignReview
      campaignData={campaignData}
      onSubmit={handleSubmit}
      onBack={handleBack}
      onEdit={handleEdit}
      isSubmitting={isSubmitting}
    />
  )
}

export const Route = createLazyFileRoute('/campaign-review')({
  component: CampaignReviewComponent,
})

function transformFormDataToApiRequest(formData: CampaignSetupFormData, clientsResponse?: GetClientsResponse): CreateCampaignApiRequest {
  // Get cached campaigns data to find existing campaign ID by name
  // Only get campaignId from URL search params if present
  let existingCampaignId: string | undefined;
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    existingCampaignId = params.get('campaignId') || undefined;
  }

  // Find the selected client from the clients list to get the client ID
  const selectedClient = clientsResponse?.clients?.find((client) => {
    return client.name === formData.client;
  });

  const clientId = selectedClient?.id;


  // Build containerRuleGroups payload as per new structure
  const containerOperations = formData.containers?.slice(1).map(container => container.logicOperator === 'or' ? 'Or' : 'And') || [];
  const containerOperation: 'And' | 'Or' = containerOperations.includes('Or') ? 'Or' : 'And';
  const containerRuleGroups = {
    containerOperation: containerOperation,
    containers: (formData.containers || []).map((container) => ({
      rules: (container.jobRules || []).map((rule) => ({
        field: rule.field ?? '',
        operation: (rule.operator ?? '') as CampaignRule['operation'],
        value: rule.value ?? '',
        values: rule.value ? [rule.value] : [],
      })),
      operation: (() => {
        const ruleOperations = (container.jobRules || []).slice(1).map(rule => rule.logicOperator === 'or' ? 'Or' : 'And');
        return ruleOperations.includes('Or') ? 'Or' : 'And';
      })() as 'And' | 'Or',
    }))
  };

  const selectedGoals = (formData.campaignGoals || []).map((g: string) => g.toUpperCase());
  const bidTypes: string[] = [];
  if (selectedGoals.some((g: string) => g.includes('CPA') || g.includes('APPLICATION'))) bidTypes.push('CPA');
  if (selectedGoals.some((g: string) => g.includes('CPC') || g.includes('CLICK'))) bidTypes.push('CPC');

  // Only include fields that are actually present in the form data
  const apiRequest: CreateCampaignApiRequest = {
    name: formData.campaignName,
    description: '',
    startDate: formData.campaignStartDate,
    endDate: (() => {
      if (formData.runIndefinitely) {

        return null;
      } else {

        return formData.campaignEndDate || null;
      }
    })(),
    currencyCode: formData.currencyCode,
    budget: formData.totalCampaignBudget,
    threshold: formData.budgetThreshold || 80,
    status: 'Review' as const,
    bidType: bidTypes.length > 0 ? bidTypes : ['CPA', 'CPC'],
    budgetType: formData.budgetType || 'Daily',
    containerRuleGroups,
    clientName: formData.client,
    clientId: clientId
  };

  // Only include cpa/cpc if their bidType is present
  if (bidTypes.includes('CPA')) {
    apiRequest.cpa = formData.benchmarkValues?.cpa ?? 0;
  }
  if (bidTypes.includes('CPC')) {
    apiRequest.cpc = formData.benchmarkValues?.cpc ?? 0;
  }
  // Remove cpc if not selected
  if (!bidTypes.includes('CPC') && 'cpc' in apiRequest) {
    delete apiRequest.cpc;
  }
  // Remove cpa if not selected
  if (!bidTypes.includes('CPA') && 'cpa' in apiRequest) {
    delete apiRequest.cpa;
  }

  // Only include id field when an existing campaign is found (for editing existing campaigns)
  if (existingCampaignId) {
    apiRequest.id = existingCampaignId;
  }

  return apiRequest;
}