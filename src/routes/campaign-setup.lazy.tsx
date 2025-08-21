import { createLazyFileRoute, useNavigate, useSearch } from '@tanstack/react-router'
import { CampaignSetupForm } from '@/features/campaigns/components/CampaignSetupForm'
import { CampaignFormSkeleton } from '@/features/campaigns/components/CampaignSkeletons'
import type { CampaignSetupFormData } from '@/features/campaigns/types'
import { useState, useEffect, useRef } from 'react'
import { useFormState } from '@/contexts/FormStateContext'
import { useCampaignWithStats } from '@/features/campaigns/hooks/useCampaigns'
import { useClients } from '@/features/client-management/hooks/useClients'
import { Button } from '@/components/ui/button';

type SearchParams = {
  campaignId?: string
}

export const Route = createLazyFileRoute('/campaign-setup')({
  component: CampaignSetupPage,
  errorComponent: () => {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Page Loading Error
          </h1>
          <p className="text-gray-600 mb-6">
            Failed to load the campaign setup page. Please try refreshing.
          </p>
          <Button
            onClick={() => location.reload()}
            className="w-full"
          >
            Refresh Page
          </Button>
        </div>
      </div>
    )
  },
})

function CampaignSetupPage() {
  const navigate = useNavigate()
  const searchParams = useSearch({ strict: false }) as SearchParams
  const campaignId = searchParams.campaignId || ''
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { getInitialCampaignData, setCampaignData, formState } = useFormState()
  const [initialData, setInitialData] = useState<CampaignSetupFormData | null>(null)
  const hasInitialized = useRef(false)
  const lastCampaignId = useRef<string>('')
  const campaignData = formState.campaignData as CampaignSetupFormData | null

  // Fetch campaign data if editing (campaignId is provided)
  const { data: campaignWithStats, isLoading: isCampaignLoading } = useCampaignWithStats(campaignId)

  // Fetch clients data early to ensure it's available for the form
  useClients() // Early trigger for client data loading

  // If editing a campaign, override initial data with fetched campaign data
  useEffect(() => {
    // Reset initialization flag if campaignId changed
    if (lastCampaignId.current !== campaignId) {
      hasInitialized.current = false;
      lastCampaignId.current = campaignId;
    }

    // Avoid processing if we've already initialized for this campaignId
    if (hasInitialized.current) return;

    if (campaignId && campaignWithStats) {
      const campaign = campaignWithStats;

      const containers = campaign?.containerRuleGroups?.containers?.map((ruleGroup, index) => ({
        id: `container-${index}`,
        name: `Container ${index + 1}`,
        logicOperator: campaign.containerRuleGroups.containerOperation?.toLowerCase() as 'and' | 'or' || 'and',
        jobRules: ruleGroup.rules?.map((rule, ruleIndex) => ({
          field: rule.field,
          operator: rule.operation,
          value: rule.value ,
          values: rule.values, // For multi-value operations like 'In' or 'NotIn'
          logicOperator: (ruleIndex < ruleGroup.rules.length - 1) ? 'and' : undefined as 'and' | 'or' | undefined,
        })) || [],
      })) || [];

      // Derive campaign goals based on form data if present, otherwise campaign data
      const campaignGoals: string[] = [];
      if (campaignData?.benchmarkValues) {
        // Use form data
        if (campaignData.benchmarkValues?.cpa) {
          campaignGoals.push('Expected CPAs');
        }
        if (campaignData.benchmarkValues?.cpc) {
          campaignGoals.push('Expected CPCs');
        }
        if (campaignData.benchmarkValues?.qualifiedApplications) {
          if (!campaignGoals.includes('Qualified Applications')) {
            campaignGoals.push('Qualified Applications');
          }
        }
      } else {
        // Use API data
        if (campaign.bidType === 'CPA' || campaign.cpa || campaign.netCPA) {
          campaignGoals.push('Expected CPAs');
        }
        if (campaign.bidType === 'CPC' || campaign.cpc || campaign.netCPC) {
          campaignGoals.push('Expected CPCs');
        }
        if (campaign.achievedCTAs) {
          if (!campaignGoals.includes('Qualified Applications')) {
            campaignGoals.push('Qualified Applications');
          }
        }
      }

      // Transform campaign data to match CampaignSetupFormData structure
      const campaignFormData: CampaignSetupFormData = {
        client: campaignData?.client || campaign.clientName || 'Default Client',
        campaignName: campaignData?.campaignName||campaign.name,
        campaignStartDate: campaignData?.campaignStartDate||campaign.startDate?.split('T')[0] || '', // Convert to YYYY-MM-DD format
        campaignEndDate: campaignData?.campaignEndDate||campaign.endDate?.split('T')[0] || '',
        runIndefinitely: !campaignData?.campaignEndDate||!campaign.endDate,
        totalCampaignBudget: campaignData?.totalCampaignBudget||campaign.budget,
        budgetType: campaignData?.budgetType||campaign.budgetType || 'Daily', // You may need to derive this from campaign data
        currencyCode: campaignData?.currencyCode||campaign.currencyCode as 'USD' | 'EUR' | 'GBP' | 'INR',
        budgetThreshold: campaignData?.budgetThreshold||campaign.threshold,
        campaignGoals: campaignGoals,
        benchmarkValues: {
          cpa: campaignData?.benchmarkValues?.cpa || campaign.cpa || undefined,
          cpc: campaignData?.benchmarkValues?.cpc || campaign.cpc || undefined,
          qualifiedApplications: undefined,
          conversionsToHire: undefined,
        },
        containers: campaignData?.containers||containers,
        bidTypes: campaignData?.bidTypes||campaign?.bidTypes || ['CPC'], // Set bid type from campaign data
      }

      // Update the form state with campaign data
      setCampaignData(campaignFormData)
      setInitialData(campaignFormData)
      hasInitialized.current = true
    } else if (!campaignId) {
      // Only call getInitialCampaignData when not editing a campaign
      const baseInitialData = getInitialCampaignData()
      if (baseInitialData) {
        setInitialData(baseInitialData as CampaignSetupFormData)
      } else {
        setInitialData(null)
      }
      hasInitialized.current = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId, campaignWithStats]) // Excluded getInitialCampaignData and setCampaignData to prevent re-renders

  // Show loading screen while fetching campaign data for editing or submitting
  if ((campaignId && isCampaignLoading) || isSubmitting) {
    return <CampaignFormSkeleton />
  } 

  const handleSubmit = async (data: CampaignSetupFormData) => {
    setIsSubmitting(true)
    try {
      // Save campaign data to form state
      setCampaignData(data)

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Navigate to the campaign review page, passing campaignId if present
      navigate({ to: '/campaign-review', search: campaignId ? { campaignId } : undefined })
    } catch (error) {
      console.error('Error submitting campaign:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    // Navigate to the client management dashboard page
    setCampaignData({});
    navigate({
      to: '/dashboard',
      search: {
        showModal: 'true',
        clientData: JSON.stringify({
          clientName: formState.clientData?.clientName || '',
          clientEmail: formState.clientData?.clientEmail || '',
          feedUrl: formState.clientData?.feedUrl || ''
        })
      }
    })
  }


  return (
    <CampaignSetupForm
      onSubmit={handleSubmit}
      isLoading={isSubmitting}
      initialData={initialData || undefined}
      onCancel={handleCancel}
      campaignId={campaignId}
    />
  )
}