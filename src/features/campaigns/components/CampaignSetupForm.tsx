import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, Calendar } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Pipeline } from '@/components/pipeline';
import type { PipelineStep } from '@/components/pipeline';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ReusableDropdown } from '@/components/ui/reusable-dropdown';
import type { CampaignSetupFormData } from '../types';
import { RuleBuilder } from './RuleBuilder';
import { CAMPAIGN_GOALS_OPTIONS } from '../constants/options';
import { BenchmarkValuesForm } from './BenchmarkValuesForm';
import { useClients } from '@/features/client-management/hooks/useClients';
import { useFormState } from '@/contexts/FormStateContext';
import { useValidateCampaign } from '@/features/campaigns';
import { useCurrentUser } from '@/common/hooks/auth';
import type { CreateCampaignValidateRequest, CampaignRule } from '../types';

// Form validation schema - matching exactly with CampaignSetupFormData
const campaignSetupSchema = z.object({
  client: z.string().min(1, 'Client is required'),
  campaignName: z.string().min(1, 'Campaign name is required'),
  campaignStartDate: z.string().min(1, 'Start date is required'),
  campaignEndDate: z.string(),
  runIndefinitely: z.boolean(),
  totalCampaignBudget: z.number().min(0.01, 'Budget must be greater than 0'),
  budgetType: z.enum(['Daily', 'Weekly', 'Monthly']),
  currencyCode: z.enum(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD', 'NZD']),
  budgetThreshold: z.number().min(0).max(100, 'Threshold must be between 0-100').optional(),
  campaignGoals: z.array(z.string()).min(1, 'Select at least one campaign goal'),
  benchmarkValues: z.object({
    cpa: z.number().min(0, 'CPA must be positive').optional(),
    cpc: z.number().min(0, 'CPC must be positive').optional(),
    cpl: z.number().min(0, 'CPL must be positive').optional(),
    cpm: z.number().min(0, 'CPM must be positive').optional(),
    ctr: z.number().min(0, 'CTR must be positive').optional(),
    cvr: z.number().min(0, 'CVR must be positive').optional(),
    qualifiedApplications: z.number().min(0, 'Qualified Applications must be positive').optional(),
    conversionsToHire: z.number().min(0, 'Conversions to Hire must be positive').optional(),
  }),
  containers: z.array(z.object({
    id: z.string(),
    name: z.string(),
    logicOperator: z.enum(['and', 'or']).optional(),
    jobRules: z.array(z.object({
      field: z.string().optional(),
      operator: z.string().optional(),
      value: z.string().optional(),
      logicOperator: z.enum(['and', 'or']).optional(),
    })).optional(),
  })).optional(),
  bidTypes: z.array(z.string()),
})
  .refine(
    (data) => {
      // Only validate if CPA is present and totalCampaignBudget is present
      const cpa = data.benchmarkValues?.cpa;
      const budget = data.totalCampaignBudget;
      if (cpa !== undefined && cpa !== null && budget !== undefined && budget !== null) {
        return cpa <= budget;
      }
      return true;
    },
    {
      message: 'CPA cannot exceed total campaign budget',
      path: ['benchmarkValues', 'cpa'],
    }
  )
  .refine(
    (data) => {
      // Only validate if CPC is present and totalCampaignBudget is present
      const cpc = data.benchmarkValues?.cpc;
      const budget = data.totalCampaignBudget;
      if (cpc !== undefined && cpc !== null && budget !== undefined && budget !== null) {
        return cpc <= budget;
      }
      return true;
    },
    {
      message: 'CPC cannot exceed total campaign budget',
      path: ['benchmarkValues', 'cpc'],
    }
  )
  .refine(
    (data) => {
      if (data.runIndefinitely) return true;
      if (!data.campaignStartDate || !data.campaignEndDate) return true;
      // Compare dates as YYYY-MM-DD
      return new Date(data.campaignEndDate) >= new Date(data.campaignStartDate);
    },
    {
      message: 'End date cannot be before start date',
      path: ['campaignEndDate'],
    }
  )
  .refine(
    (data) => {
      // Validate CPA is required for CPA-related goals
      const selectedGoals = data.campaignGoals || [];
      const benchmarkValues = data.benchmarkValues || {};

      const hasCPAGoal = selectedGoals.includes('Expected CPAs');

      if (hasCPAGoal) {
        const cpaValue = benchmarkValues.cpa;
        return cpaValue !== undefined && cpaValue !== null && cpaValue > 0;
      }

      return true;
    },
    {
      message: 'CPA value is required for Expected CPAs goal',
      path: ['benchmarkValues', 'cpa'],
    }
  )
  .refine(
    (data) => {
      // Validate CPC is required for CPC-related goals
      const selectedGoals = data.campaignGoals || [];
      const benchmarkValues = data.benchmarkValues || {};

      const hasCPCGoal = selectedGoals.includes('Expected CPCs');

      if (hasCPCGoal) {
        const cpcValue = benchmarkValues.cpc;
        return cpcValue !== undefined && cpcValue !== null && cpcValue > 0;
      }

      return true;
    },
    {
      message: 'CPC value is required for Expected CPCs goal',
      path: ['benchmarkValues', 'cpc'],
    }
  );

interface CampaignSetupFormProps {
  onSubmit: (data: CampaignSetupFormData) => void;
  isLoading?: boolean;
  initialData?: Partial<CampaignSetupFormData>;
  onCancel: () => void;
  campaignId?: string;
}

export function CampaignSetupForm({
  onSubmit,
  isLoading = false,
  initialData,
  onCancel,
  campaignId,
}: Readonly<CampaignSetupFormProps>) {

  // Add queryClient instance for React Query cache
  const queryClient = useQueryClient();
  const [hasOneCompleteRule, setHasOneCompleteRule] = useState(false);
  console.log({ hasOneCompleteRule })

  // State for matched jobs data
  const [matchedJobsData, setMatchedJobsData] = useState<{ count: number; totalJobCount: number } | null>(null);
  const matchedJobsPercentage = (matchedJobsData)
    ? (matchedJobsData.totalJobCount > 0
      ? Math.round((matchedJobsData.count / matchedJobsData.totalJobCount) * 100)
      : 0)
    : 0;
  // Track if Calculate was successfully run
  const [hasCalculated, setHasCalculated] = useState(false);
  // Track if there are any rules

  // Handler for Back button
  // Initialize validation mutation
  const validateCampaignMutation = useValidateCampaign();
  const { currentUser } = useCurrentUser();
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isGoalsDropdownOpen, setIsGoalsDropdownOpen] = useState(false);
  const datePickerRef = useRef<HTMLDivElement>(null);
  const goalsDropdownRef = useRef<HTMLDivElement>(null);
  // State for client dropdown
  const initialDataProcessed = useRef<Partial<CampaignSetupFormData> | null>(null);

  // Helper function to format dates consistently using OS locale and timezone
  const formatDate = (dateString: string) => {
    if (!dateString) return '';

    // Handle timezone-aware date formatting
    const date = dateString.includes('T') || dateString.includes('Z') || dateString.includes('+') || dateString.includes('-', 10)
      ? new Date(dateString) // ISO string with timezone info
      : new Date(dateString + 'T00:00:00'); // Add time component to treat as local date

    // Use system default locale (undefined) to match OS locale settings
    // This will make the label format consistent with HTML date input display
    return date.toLocaleDateString(undefined, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  // Helper function to get date in YYYY-MM-DD format using local timezone
  const getLocalDateString = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const form = useForm<CampaignSetupFormData>({
    resolver: zodResolver(campaignSetupSchema),
    defaultValues: {
      client: '',
      campaignName: '',
      campaignStartDate: '',
      campaignEndDate: '',
      runIndefinitely: false,
      totalCampaignBudget: 0,
      budgetType: 'Daily',
      currencyCode: 'USD',
      budgetThreshold: 0,
      campaignGoals: [],
      benchmarkValues: {
        cpa: undefined,
        cpc: undefined,
        cpl: undefined,
        cpm: undefined,
        ctr: undefined,
        cvr: undefined,
        qualifiedApplications: undefined,
        conversionsToHire: undefined,
      },
      containers: [],
      bidTypes: [],
    },
    mode: 'onChange',
  });

  // Fetch clients data for dropdown
  const { data: clientsResponse, isLoading: isLoadingClients, error: clientsError } = useClients();

  // Transform form data to validation request format
  const transformFormDataToValidateRequest = (formData: CampaignSetupFormData): CreateCampaignValidateRequest => {
    // Find the selected client from the clients list to get the client ID
    const selectedClient = clientsResponse?.clients?.find(client => {
      return client.name === formData.client;
    });

    const clientId = selectedClient?.id || '';

    // Map form operators to API operation types


    const containerOperations = formData.containers?.slice(1).map(container => container.logicOperator === 'or' ? 'Or' : 'And') || [];
    const containerOperation: 'And' | 'Or' = containerOperations.includes('Or') ? 'Or' : 'And';
    const containerRuleGroups = {
      containerOperation: containerOperation,
      containers: (formData.containers || []).map((container) => ({
        rules: (container.jobRules || []).map((rule) => ({
          field: rule.field ?? '',
          operation: (rule.operator ?? '') as CampaignRule['operation'],
          value: rule.value ?? '',
          values: rule.value ? [rule.value] : rule.values,
        })),
        operation: (() => {
          const ruleOperations = (container.jobRules || []).slice(1).map(rule => rule.logicOperator === 'or' ? 'Or' : 'And');
          return ruleOperations.includes('Or') ? 'Or' : 'And';
        })() as 'And' | 'Or',
      }))
    };

    // Determine bidTypes from campaign goals
    const selectedGoals = (formData.campaignGoals || []).map((g: string) => g.toUpperCase());
    const bidTypes: string[] = [];
    if (selectedGoals.some((g: string) => g.includes('CPA') || g.includes('APPLICATION'))) bidTypes.push('CPA');
    if (selectedGoals.some((g: string) => g.includes('CPC') || g.includes('CLICK'))) bidTypes.push('CPC');

    // Construct full name from available parts
    const getUserDisplayName = () => {
      if (currentUser?.name) return currentUser.name;

      const firstName = currentUser?.given_name || '';
      const lastName = currentUser?.family_name || '';

      if (firstName && lastName) {
        return `${firstName} ${lastName}`;
      } else if (firstName) {
        return firstName;
      } else if (lastName) {
        return lastName;
      } else if (currentUser?.email) {
        // Extract name from email if no other name is available
        return currentUser.email.split('@')[0];
      }

      return 'Unknown User';
    };

    const userDisplayName = getUserDisplayName();

    // Build validation request
    const validateRequest: CreateCampaignValidateRequest = {
      name: formData.campaignName,
      description: '',
      startDate: formData.campaignStartDate,
      endDate: formData.runIndefinitely ? null : (formData.campaignEndDate || null),
      createdDate: new Date().toISOString(),
      modifiedDate: new Date().toISOString(),
      createdBy: userDisplayName,
      modifiedBy: userDisplayName,
      currencyCode: formData.currencyCode,
      budget: formData.totalCampaignBudget,
      threshold: formData.budgetThreshold || 80,
      status: 'Review',
      containerRuleGroups,
      applyType: 'DirectTraffic',
      bidTypes: bidTypes.length > 0 ? bidTypes : ['CPA', 'CPC'],
      budgetType: formData.budgetType,
      clientId: clientId,
      clientName: formData.client
    };

    // Only include id field when campaignId is present (for editing existing campaigns)
    if (campaignId) {
      validateRequest.id = campaignId;
    }
    // Only include cpa/cpc if their bidType is present
    if (bidTypes.includes('CPA')) {
      validateRequest.cpa = formData.benchmarkValues?.cpa ?? 0;
    }
    if (bidTypes.includes('CPC')) {
      validateRequest.cpc = formData.benchmarkValues?.cpc ?? 0;
    }
    // Remove cpc if not selected
    if (!bidTypes.includes('CPC') && 'cpc' in validateRequest) {
      delete validateRequest.cpc;
    }
    // Remove cpa if not selected
    if (!bidTypes.includes('CPA') && 'cpa' in validateRequest) {
      delete validateRequest.cpa;
    }
    if (isFromClientCreation && clientData?.feedUrl && queryClient) {
      const cachedData = queryClient.getQueryData(['client-create', clientData.feedUrl]) as { id?: string } | undefined;
      if (cachedData && cachedData.id) {
        validateRequest.clientId = cachedData.id;
      }
    }
    return validateRequest;
  };

  // Get client data from form state context to detect navigation source
  const { clientData } = useFormState();

  // Determine if we came from client creation flow
  const isFromClientCreation = Boolean(clientData?.clientName);

  // Update form values when initialData changes (e.g., when navigating back from review)
  useEffect(() => {
    // Only process if initialData actually changed
    if (initialData && initialDataProcessed.current !== initialData) {
      initialDataProcessed.current = initialData;

      // Reset form with new values
      form.reset({
        client: initialData.client || '',
        campaignName: initialData.campaignName || '',
        campaignStartDate: initialData.campaignStartDate || getLocalDateString(new Date()),
        campaignEndDate: initialData.campaignEndDate || '',
        runIndefinitely: initialData.runIndefinitely || false,
        totalCampaignBudget: initialData.totalCampaignBudget || 0,
        budgetType: initialData.budgetType || 'Daily',
        budgetThreshold: initialData.budgetThreshold, // Don't provide a default value if undefined
        campaignGoals: initialData.campaignGoals || [],
        benchmarkValues: {
          cpa: initialData.benchmarkValues?.cpa,
          cpc: initialData.benchmarkValues?.cpc,
          cpl: initialData.benchmarkValues?.cpl,
          cpm: initialData.benchmarkValues?.cpm,
          ctr: initialData.benchmarkValues?.ctr,
          cvr: initialData.benchmarkValues?.cvr,
          qualifiedApplications: initialData.benchmarkValues?.qualifiedApplications,
          conversionsToHire: initialData.benchmarkValues?.conversionsToHire,
        },
        containers: initialData.containers && initialData.containers.length > 0
          ? initialData.containers
          : [{
            id: 'container0',
            name: 'Container 1',
            logicOperator: 'and',
            jobRules: [{
              field: '',
              operator: '',
              value: '',
              logicOperator: 'and',
            }],
          }],
        bidTypes: Array.isArray(initialData.bidTypes) && initialData.bidTypes.length > 0
          ? initialData.bidTypes
          : ['CPA', 'CPC'],
        currencyCode: initialData.currencyCode || 'USD',
      });
    }
  }, [initialData, form, isFromClientCreation]);

  // Update client field when coming from client creation
  useEffect(() => {
    if (isFromClientCreation && clientData?.clientName) {
      form.setValue('client', clientData.clientName);
    }
  }, [isFromClientCreation, clientData, form]);

  // Consolidate all form.watch() calls to prevent multiple subscriptions
  const watchedValues = form.watch(['runIndefinitely', 'campaignEndDate', 'currencyCode', 'campaignGoals']);
  const [runIndefinitely, campaignEndDate, currencyCode, campaignGoals] = watchedValues;

  // Handle runIndefinitely toggle - set default end date when unchecked
  useEffect(() => {
    if (!runIndefinitely && !campaignEndDate) {
      const defaultEndDate = new Date();
      defaultEndDate.setMonth(defaultEndDate.getMonth() + 3);
      form.setValue('campaignEndDate', getLocalDateString(defaultEndDate));
    }
  }, [runIndefinitely, campaignEndDate, form]);

  // Memoized callback functions to prevent infinite re-renders

  const handleSubmit = (data: CampaignSetupFormData) => {
    // Only clear end date if explicitly running indefinitely
    if (data.runIndefinitely) {
      data.campaignEndDate = '';
    }

    // Filter benchmark values to only include values for selected campaign goals
    const filteredBenchmarkValues = Object.keys(data.benchmarkValues).reduce((acc, key) => {
      const benchmarkKey = key as keyof typeof data.benchmarkValues;
      const value = data.benchmarkValues[benchmarkKey];
      // Only exclude undefined/null, keep zero
      if (value !== undefined && value !== null) {
        // Map benchmark keys to campaign goal patterns
        const goalMappings: Record<string, string[]> = {
          cpa: ['Cost Per Application', 'CPA'],
          cpc: ['Cost Per Click', 'CPC'],
          cpl: ['Cost Per Lead', 'CPL'],
          cpm: ['Cost Per Mille', 'CPM'],
          ctr: ['Click Through Rate', 'CTR'],
          cvr: ['Conversion Rate', 'CVR'],
          qualifiedApplications: ['Qualified Applications', 'Applications'],
          conversionsToHire: ['Conversions to Hire', 'Hire Rate']
        };
        // Check if any selected campaign goal matches this benchmark key
        const relatedGoals = goalMappings[benchmarkKey] || [];
        const hasMatchingGoal = data.campaignGoals.some(goal =>
          relatedGoals.some(relatedGoal =>
            goal.toLowerCase().includes(relatedGoal.toLowerCase()) ||
            relatedGoal.toLowerCase().includes(goal.toLowerCase())
          )
        );
        if (hasMatchingGoal) {
          acc[benchmarkKey] = value;
        }
      }
      return acc;
    }, {} as Partial<typeof data.benchmarkValues>);

    // Update the data with filtered benchmark values
    const cleanedData = {
      ...data,
      benchmarkValues: filteredBenchmarkValues
    };

    onSubmit(cleanedData as CampaignSetupFormData);
  };

  // Shared validation and error handling logic
  const validateFormAndScrollToError = async () => {
    // Ensure bidTypes is always a valid array before validation
    let formValuesBeforeTrigger = form.getValues();
    if (!Array.isArray(formValuesBeforeTrigger.bidTypes) || formValuesBeforeTrigger.bidTypes.length === 0) {
      // Auto-set bidTypes based on campaign goals
      const selectedGoals = (formValuesBeforeTrigger.campaignGoals || []).map((g: string) => g.toUpperCase());
      const bidTypes: string[] = [];
      if (selectedGoals.some((g: string) => g.includes('CPA') || g.includes('APPLICATION'))) bidTypes.push('CPA');
      if (selectedGoals.some((g: string) => g.includes('CPC') || g.includes('CLICK'))) bidTypes.push('CPC');
      form.setValue('bidTypes', bidTypes.length > 0 ? bidTypes : ['CPA', 'CPC']);
      formValuesBeforeTrigger = form.getValues();
    }

    const isFormValid = await form.trigger();

    if (!isFormValid) {
      const formValues = form.getValues();

      // Simple scroll to first error
      let firstErrorElement: HTMLElement | null = null;

      // Check client field first
      if (!formValues.client) {
        firstErrorElement = document.querySelector(`[name="client"]`) as HTMLElement;
      } else if (!formValues.campaignName) {
        firstErrorElement = document.querySelector(`[name="campaignName"]`) as HTMLElement;
      } else if (!formValues.campaignStartDate) {
        firstErrorElement = document.querySelector(`[name="campaignStartDate"]`) as HTMLElement;
      } else if (!formValues.totalCampaignBudget || formValues.totalCampaignBudget <= 0) {
        firstErrorElement = document.querySelector(`[name="totalCampaignBudget"]`) as HTMLElement;
      } else if (!formValues.campaignGoals || formValues.campaignGoals.length === 0) {
        // Try to scroll to the campaign goals dropdown container if present
        const goalsDropdown = goalsDropdownRef?.current;
        if (goalsDropdown) {
          goalsDropdown.scrollIntoView({ behavior: 'smooth', block: 'center' });
          goalsDropdown.focus();
          firstErrorElement = goalsDropdown;
        } else {
          firstErrorElement = document.querySelector(`[name="campaignGoals"]`) as HTMLElement;
        }
      } else if (formValues.budgetThreshold !== undefined && (formValues.budgetThreshold < 0 || formValues.budgetThreshold > 100)) {
        firstErrorElement = document.querySelector(`[name="budgetThreshold"]`) as HTMLElement;
      } else {
        // Check for specific benchmark validation errors
        const formErrors = form.formState.errors;

        // Check if CPA is required but missing
        if (formErrors.benchmarkValues?.cpa) {
          firstErrorElement = document.querySelector(`[name="benchmarkValues.cpa"]`) as HTMLElement;
        }
        // Check if CPC is required but missing
        else if (formErrors.benchmarkValues?.cpc) {
          firstErrorElement = document.querySelector(`[name="benchmarkValues.cpc"]`) as HTMLElement;
        }
        // Check for general benchmark values error
        else if (formErrors.benchmarkValues?.message) {
          // Try to find the first benchmark input field
          firstErrorElement = document.querySelector(`[name="benchmarkValues.cpa"]`) as HTMLElement ||
            document.querySelector(`[name="benchmarkValues.cpc"]`) as HTMLElement;
        }
      }

      if (firstErrorElement) {
        firstErrorElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
        firstErrorElement.focus();
      }
      return false;
    }
    return true;
  };

  // Handle form submission
  const handleFormSubmission = async () => {
    let errorMessage = '';

    // Check if clients data is loaded
    if (!clientsResponse?.clients) {
      errorMessage = 'Clients data not loaded yet! Please wait for clients to load or refresh the page.';
      return;
    }

    const isValid = await validateFormAndScrollToError();

    if (!isValid) {
      errorMessage = 'Form validation failed. Please check required fields and correct any errors.';
      return;
    }

    const data = form.getValues();

    try {
      // Call campaign validation before proceeding to review
      const validateRequest = transformFormDataToValidateRequest(data);

      await validateCampaignMutation.mutateAsync(validateRequest);

      handleSubmit(data);
    } catch (error) {
      errorMessage = 'Campaign validation failed. Please try again.';
      console.error(errorMessage, error);
      // The error toast is already handled by the mutation's onError callback
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleFormSubmission();
  };

  // Pipeline steps configuration - step 2 is now active
  const pipelineSteps: PipelineStep[] = [
    { id: 1, label: 'Client & Data Source', isActive: false, isCompleted: true },
    { id: 2, label: 'Campaign Setup', isActive: true, isCompleted: false },
    { id: 3, label: 'Review & Submit', isActive: false, isCompleted: false }
  ];

  // Close date picker if clicked outside

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (datePickerRef.current && !datePickerRef.current.contains(target)) {
        setIsDatePickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [datePickerRef]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (goalsDropdownRef.current && !goalsDropdownRef.current.contains(target)) {
        setIsGoalsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [goalsDropdownRef]);


  const [isSubmitEnabled, setSubmitEnabled] = useState(true);
  // Memoized setter that only updates if value changes
  const memoizedSetSubmitEnabled = useCallback((enabled: boolean) => {
    setSubmitEnabled(prev => (prev !== enabled ? enabled : prev));
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Pipeline Progress */}
      <Pipeline steps={pipelineSteps} />

      {/* Main Content */}
      <div className="flex-1 px-6 py-6">
        <div className="max-w-6xl mx-auto">
          <div
            className="bg-white rounded-xl border border-gray-200 p-6"
            style={{
              boxShadow: '0px 15px 30px 0px #0000001A, 0px 8px 15px 0px #00000015'
            }}
          >
            <div className="mb-8">
              <h1 className="text-2xl font-semibold text-gray-900 mb-2 text-left">Campaign Setup</h1>
              <p className="text-gray-600 text-left">Define your campaign and select the publisher's network.</p>
            </div>

            <Form {...form}>
              <form onSubmit={handleFormSubmit} className="space-y-8">
                {/* Campaign Details Section */}
                <div className="space-y-6 mb-3">
                  <h2 className="text-gray-900 text-left mb-4 bg-gray-50 p-3 rounded-md font-semibold" style={{ fontSize: '20px' }}>Campaign Details</h2>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Client Field */}
                        <FormField
                          control={form.control}
                          name="client"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium" style={{ color: '#555555' }}>
                                Client <span className="text-red-500">*</span>
                              </FormLabel>
                              <FormControl>
                                {(isFromClientCreation || campaignId) ? (
                                  // Disabled field when coming from client creation or editing campaign
                                  <Input
                                    {...field}
                                    disabled
                                    className="bg-gray-100 border-0 rounded-md text-gray-900 opacity-60 cursor-not-allowed text-sm h-[42px]"
                                    style={{ backgroundColor: '#F5F5F5', fontSize: '14px' }}
                                    placeholder={isFromClientCreation ? "Client from previous step" : "Client name cannot be changed while editing"}
                                  />
                                ) : (
                                  // Custom dropdown for client selection with rounded options
                                  <div className="w-full">
                                    <ReusableDropdown
                                      value={field.value}
                                      onChange={field.onChange}
                                      options={
                                        isLoadingClients ? [{ value: '', label: 'Loading clients...' }] :
                                          clientsError ? [{ value: '', label: 'Error loading clients' }] :
                                            !clientsResponse?.clients || clientsResponse.clients.length === 0 ? [{ value: '', label: 'No clients found' }] :
                                              clientsResponse.clients.map((client) => ({
                                                value: client.name,
                                                label: client.name
                                              }))
                                      }
                                      placeholder="Select a client"
                                      disabled={isLoadingClients}
                                      className="w-full !max-w-none [&>button]:!max-w-none [&>button]:!w-full [&>button>span]:!max-w-none [&>button]:!h-[42px]"
                                      name="client"
                                    />
                                  </div>
                                )}
                              </FormControl>
                              {clientsError && (
                                <p className="text-sm text-red-600 mt-1">
                                  Failed to load clients. Please refresh the page.
                                </p>
                              )}
                            </FormItem>
                          )}
                        />

                        {/* Campaign Name Field */}
                        <FormField
                          control={form.control}
                          name="campaignName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium" style={{ color: '#555555' }}>
                                Campaign Name <span className="text-red-500">*</span>
                              </FormLabel>
                              <FormControl>
                                <input
                                  {...field}
                                  type="text"
                                  placeholder="Example: GlobalTech Q3 Software Hiring Drive"
                                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 h-[42px] font-normal placeholder:text-gray-500 placeholder:font-normal bg-white text-sm"
                                  style={{ fontWeight: 'normal' }}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      {/* Error messages outside the grid to prevent layout shift */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <FormField
                            control={form.control}
                            name="client"
                            render={() => <FormMessage />}
                          />
                        </div>
                        <div>
                          <FormField
                            control={form.control}
                            name="campaignName"
                            render={() => <FormMessage />}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                      {/* Campaign Dates */}
                      <FormField
                        control={form.control}
                        name="campaignStartDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium" style={{ color: '#555555' }}>
                              Campaign Start & End Dates <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <div className="space-y-3">
                                {/* Date Range Display */}
                                <div className="relative">
                                  <div
                                    className="flex items-center border border-gray-300 rounded-md px-3 py-2 bg-white h-[42px] cursor-pointer hover:border-blue-500"
                                    onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                                  >
                                    <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                                    <span className="text-gray-900 text-sm">
                                      {field.value ?
                                        formatDate(field.value) :
                                        formatDate(getLocalDateString(new Date()))
                                      }
                                      {!runIndefinitely && (
                                        <>
                                          {' - '}
                                          {campaignEndDate ?
                                            formatDate(campaignEndDate) :
                                            (() => {
                                              const defaultEndDate = new Date();
                                              defaultEndDate.setMonth(defaultEndDate.getMonth() + 3);
                                              return formatDate(getLocalDateString(defaultEndDate));
                                            })()
                                          }
                                        </>
                                      )}
                                    </span>
                                  </div>

                                  {/* Date Picker Dropdown */}
                                  {isDatePickerOpen && (
                                    <div className="absolute top-full left-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50 p-4 w-96" ref={datePickerRef}>
                                      <div className="grid grid-cols-2 gap-4">
                                        {/* Start Date */}
                                        <div>
                                          <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                                          <input
                                            type="date"
                                            {...field}
                                            value={field.value || getLocalDateString(new Date())}
                                            min={getLocalDateString(new Date())}
                                            className="w-full px-3 py-2 border text-sm border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent h-[42px]"
                                            onChange={(e) => {
                                              field.onChange(e.target.value);
                                            }}
                                          />
                                        </div>

                                        {/* End Date */}
                                        {!runIndefinitely && (
                                          <FormField
                                            control={form.control}
                                            name="campaignEndDate"
                                            render={({ field: endDateField }) => {
                                              // Ensure end date has a default value when runIndefinitely is false
                                              if (!endDateField.value && !runIndefinitely) {
                                                const defaultEndDate = new Date();
                                                defaultEndDate.setMonth(defaultEndDate.getMonth() + 3);
                                                const defaultValue = getLocalDateString(defaultEndDate);
                                                endDateField.onChange(defaultValue);
                                              }
                                              return (
                                                <div>
                                                  <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                                                  <input
                                                    type="date"
                                                    {...endDateField}
                                                    value={endDateField.value || (() => {
                                                      const defaultEndDate = new Date();
                                                      defaultEndDate.setMonth(defaultEndDate.getMonth() + 3);
                                                      return getLocalDateString(defaultEndDate);
                                                    })()}
                                                    min={getLocalDateString(new Date())}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-sm focus:border-transparent h-[42px]"
                                                  />
                                                </div>
                                              );
                                            }}
                                          />
                                        )}
                                      </div>

                                      {/* Close Button */}
                                      <div className="mt-4 flex justify-end">
                                        <button
                                          type="button"
                                          onClick={() => setIsDatePickerOpen(false)}
                                          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                          Done
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Run Indefinitely Checkbox */}
                                <FormField
                                  control={form.control}
                                  name="runIndefinitely"
                                  render={({ field: checkboxField }) => (
                                    <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                                      <FormControl>
                                        <input
                                          type="checkbox"
                                          checked={checkboxField.value}
                                          onChange={(e) => {
                                            checkboxField.onChange(e.target.checked);
                                            if (e.target.checked) {
                                              form.setValue('campaignEndDate', '');
                                            }
                                          }}
                                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                      </FormControl>
                                      <FormLabel className="text-gray-700" style={{ fontSize: '14px', fontWeight: 400 }}>
                                        Run indefinitely
                                      </FormLabel>
                                    </FormItem>
                                  )}
                                />
                              </div>
                            </FormControl>
                            {/* Show end date error message below the main date picker UI */}
                            {!runIndefinitely && <FormMessage />}
                          </FormItem>
                        )}
                      />

                      {/* Budget Type and Campaign Budget Column */}
                      <div className="space-y-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Budget Type Dropdown */}
                          <FormField
                            control={form.control}
                            name="budgetType"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm font-medium" style={{ color: '#555555' }}>
                                  Budget Type <span className="text-red-500">*</span>
                                </FormLabel>
                                <FormControl>
                                  <div className="w-full">
                                    <ReusableDropdown
                                      value={field.value}
                                      onChange={field.onChange}
                                      options={[
                                        { value: 'Daily', label: 'Daily' },
                                        { value: 'Weekly', label: 'Weekly (Mon - Sun)' },
                                        { value: 'Monthly', label: 'Monthly (1st–End)' }
                                      ]}
                                      placeholder="Select budget type"
                                      className="w-full !max-w-none [&>button]:!max-w-none [&>button]:!w-full [&>button>span]:!max-w-none [&>button]:h-[42px]"
                                      name="budgetType"
                                    />
                                  </div>
                                </FormControl>
                              </FormItem>
                            )}
                          />

                          {/* Campaign Budget Input with Currency Dropdown */}
                          <FormField
                            control={form.control}
                            name="totalCampaignBudget"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm font-medium" style={{ color: '#555555' }}>
                                  Budget <span className="text-red-500">*</span>
                                </FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    {/* Unified input container with seamless currency dropdown */}
                                    <div className="flex border border-gray-300 rounded-md h-[42px] focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 bg-white">
                                      {/* Currency Dropdown Section */}
                                      <div className="relative flex-shrink-0 w-[60px] sm:w-[70px] z-10">
                                        <ReusableDropdown
                                          value={currencyCode || 'USD'}
                                          onChange={(value) => form.setValue('currencyCode', value as 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD' | 'NZD')}
                                          options={[
                                            { value: 'USD', label: 'USD' },
                                            { value: 'EUR', label: 'EUR' },
                                            { value: 'GBP', label: 'GBP' },
                                            { value: 'INR', label: 'INR' },
                                            { value: 'CAD', label: 'CAD' },
                                            { value: 'AUD', label: 'AUD' },
                                            { value: 'NZD', label: 'NZD' }
                                          ]}
                                          className="!max-w-none !w-full [&>button]:!max-w-none [&>button]:!w-full [&>button]:!h-[42px] [&>button]:!bg-gray-50 [&>button]:!border-0 [&>button]:!rounded-l-md [&>button]:!rounded-r-none [&>button]:!text-xs [&>button]:!font-medium [&>button]:!text-gray-700 [&>button]:hover:!bg-gray-100 [&>button]:!px-1 sm:[&>button]:!px-2 [&>div]:!w-[80px] sm:[&>div]:!w-[90px] [&>div>button]:!truncate-none [&>div>button]:!w-[80px] sm:[&>div>button]:!w-[90px]"
                                        />
                                        {/* Vertical divider */}
                                        <div className="absolute right-0 top-2 bottom-2 w-px bg-gray-300 pointer-events-none"></div>
                                      </div>

                                      {/* Budget Input Section */}
                                      <input
                                        type="text"
                                        placeholder="Example: 5000"
                                        className="flex-1 h-full px-2 border-0 focus:outline-none focus:ring-0 text-sm font-normal placeholder:text-gray-500 bg-white min-w-0"
                                        style={{ fontSize: '14px', fontWeight: 'normal' }}
                                        value={field.value ? field.value.toString() : ''}
                                        onChange={(e) => {
                                          const value = e.target.value.replace(/[^0-9.]/g, '');
                                          field.onChange(parseFloat(value) || 0);
                                        }}
                                      />
                                    </div>
                                  </div>
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        </div>
                        {/* Error messages row */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <FormField
                              control={form.control}
                              name="budgetType"
                              render={() => <FormMessage />}
                            />
                          </div>
                          <div>
                            <FormField
                              control={form.control}
                              name="totalCampaignBudget"
                              render={() => <FormMessage />}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Campaign Goals */}
                        <FormField
                          control={form.control}
                          name="campaignGoals"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium" style={{ color: '#555555' }}>
                                Campaign Goals <span className="text-red-500">*</span>
                              </FormLabel>
                              <FormControl>
                                <div className="relative" ref={goalsDropdownRef}>
                                  <div
                                    className="min-h-[42px] px-3 py-2 bg-white border border-gray-300 rounded-md flex items-center flex-wrap gap-1 cursor-pointer"
                                    onClick={() => setIsGoalsDropdownOpen(!isGoalsDropdownOpen)}
                                  >
                                    {(!field.value || !Array.isArray(field.value) || field.value.length === 0) ? (
                                      <span className="text-gray-500 font-normal text-sm" style={{ color: '#6B7280', fontWeight: 'normal', fontSize: '14px' }}>Select campaign goals</span>
                                    ) : (
                                      field.value.map((goal) => (
                                        <span
                                          key={goal}
                                          className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-md"
                                        >
                                          {goal}
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              const currentGoals = Array.isArray(field.value) ? field.value : [];
                                              field.onChange(currentGoals.filter(g => g !== goal));
                                            }}
                                            className="ml-1 h-3 w-3 rounded-full inline-flex items-center justify-center hover:bg-blue-200"
                                          >
                                            ×
                                          </button>
                                        </span>
                                      ))
                                    )}
                                  </div>
                                  <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />

                                  {/* Dropdown Menu */}
                                  {isGoalsDropdownOpen && (
                                    <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg z-50 max-h-60 overflow-auto">
                                      {CAMPAIGN_GOALS_OPTIONS.map((goal) => (
                                        <label
                                          key={goal}
                                          className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={field.value?.includes(goal) || false}
                                            onChange={(e) => {
                                              const currentGoals = Array.isArray(field.value) ? field.value : [];
                                              if (e.target.checked) {
                                                field.onChange([...currentGoals, goal]);
                                              } else {
                                                field.onChange(currentGoals.filter(g => g !== goal));
                                              }
                                            }}
                                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-3"
                                          />
                                          <span className="text-sm text-gray-900">{goal}</span>
                                        </label>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </FormControl>
                            </FormItem>
                          )}
                        />

                        {/* Budget Threshold */}
                        <FormField
                          control={form.control}
                          name="budgetThreshold"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium" style={{ color: '#555555' }}>Budget Threshold %</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <input
                                    {...field}
                                    type="number"
                                    min="0"
                                    max="100"
                                    placeholder="Example: 80"
                                    className="w-full px-3 py-2 pr-8 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 h-[42px] font-normal placeholder:text-gray-500 placeholder:font-normal bg-white text-sm [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none [-moz-appearance:textfield]"
                                    style={{ fontWeight: 'normal' }}
                                    value={field.value || ''}
                                    onChange={(e) => {
                                      const value = parseFloat(e.target.value) || 0;
                                      field.onChange(value);
                                      // Trigger validation immediately
                                      form.trigger('budgetThreshold');
                                    }}
                                    onInput={(e) => {
                                      const target = e.target as HTMLInputElement;
                                      const value = parseFloat(target.value) || 0;
                                      field.onChange(value);
                                      // Trigger validation on every keystroke
                                      form.trigger('budgetThreshold');
                                    }}
                                  />
                                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500"></span>
                                </div>
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      {/* Error messages outside the grid to prevent layout shift */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <FormField
                            control={form.control}
                            name="campaignGoals"
                            render={() => <FormMessage />}
                          />
                        </div>
                        <div>
                          <FormField
                            control={form.control}
                            name="budgetThreshold"
                            render={() => <FormMessage />}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Benchmark Values Section */}
                {campaignGoals.length > 0 && (
                  <div className="space-y-4 bg-blue-50/50 p-4 rounded-md">
                    <h3 className="text-base font-bold text-gray-900 text-left">
                      Benchmark Values <span className="text-red-500">*</span>
                    </h3>
                    <p className="text-sm text-gray-600 text-left">
                      Please provide the required benchmark values for your selected campaign goals.
                    </p>
                    <div className="rounded-md">
                      <BenchmarkValuesForm
                        control={form.control}
                        setValue={form.setValue}
                        selectedGoals={campaignGoals}
                        currencyCode={currencyCode}
                        errors={form.formState.errors}
                      />
                    </div>
                    {/* Show general validation error only if no field-specific errors */}
                    {form.formState.errors.benchmarkValues?.message &&
                      !form.formState.errors.benchmarkValues?.cpa?.message &&
                      !form.formState.errors.benchmarkValues?.cpc?.message && (
                        <div className="text-red-500 text-sm">
                          {form.formState.errors.benchmarkValues.message}
                        </div>
                      )}
                  </div>
                )}

                {/* Define Job Rules Section */}
                <div className="space-y-6">
                  <h2 className="text-xl text-gray-900 text-left mb-4 bg-gray-50 p-3 rounded-md font-semibold">Define Job Rules</h2>
                  <p className="text-gray-600 text-sm text-left px-4 sm:px-6">
                    Rules act as precise filters or conditions that define which items (jobs, candidates, etc) are included or targeted in a campaign.
                  </p>

                  {/* Responsive Container */}
                  <div className="space-y-6">
                    <div className="flex gap-8 flex-wrap">
                      {/* Rule Builder */}
                      <div className="flex-1 min-w-[300px]" style={{ flexBasis: '0', flexGrow: 1, flexShrink: 1 }}>
                        <RuleBuilder
                          control={form.control}
                          hasCalculated={hasCalculated}
                          setMatchedJobsData={setMatchedJobsData}
                          setHasCalculated={setHasCalculated}
                          setSubmitEnabled={memoizedSetSubmitEnabled}
                          isFromClientCreation={isFromClientCreation}
                          clientData={clientData ?? undefined}
                          setHasOneCompleteRule={setHasOneCompleteRule}
                        />
                      </div>

                      {/* Jobs Matched Panel - Fixed width on large screens */}
                      <div className="w-80 flex-shrink-0 bg-white border border-gray-200 rounded-lg p-6" style={{ minWidth: '320px', maxWidth: '100%' }}>
                        <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">Jobs Matched</h3>

                        {/* Circular Progress */}
                        <div className="flex items-center justify-center mb-6">
                          <div className="relative w-24 h-24">
                            <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                              <circle
                                cx="50"
                                cy="50"
                                r="40"
                                stroke="currentColor"
                                strokeWidth="8"
                                fill="transparent"
                                className="text-gray-200"
                              />
                              <circle
                                cx="50"
                                cy="50"
                                r="40"
                                stroke="currentColor"
                                strokeWidth="8"
                                fill="transparent"
                                strokeDasharray={`${(matchedJobsPercentage) * 2.51} ${100 * 2.51}`}
                                className="text-blue-500"
                              />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-xl font-bold text-gray-900">
                                {matchedJobsPercentage}%
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Match Status */}
                        <div className="text-center">
                          <p className="text-sm text-gray-700 leading-relaxed">
                            {(matchedJobsData) ? `${matchedJobsData?.count || 0} job matches found based on your current rules.` : 'Choose a client to get matched jobs based on your current rules.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Publishers & Bidding Section */}
                <div className="space-y-6">
                  <h2 className="text-xl text-gray-900 text-left mb-0 bg-gray-50 p-3 font-semibold">Publishers & Bidding</h2>

                  <div className="px-6 py-6">
                    <p className="text-gray-600 text-sm mb-6 text-left">
                      Your jobs will be distributed across our optimized 'GoCentriQ Publishers' network.
                    </p>

                    {/* GoCentriQ Publishers Option */}
                    <div className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg" style={{ background: '#E8F1FF4D' }}>
                      {/* Checkbox */}
                      <div className="flex items-center mt-1">
                        <input
                          type="checkbox"
                          id="centriq-publishers"
                          defaultChecked={true}
                          disabled
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-not-allowed bg-gray-100"
                        />
                      </div>

                      {/* Content */}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-medium text-gray-900">GoCentriQ Publishers</h3>
                          <span className="text-red-500 text-sm">*</span>
                        </div>
                        <p className="text-gray-600 text-sm text-left">
                          Your jobs will be distributed across our network of top job boards and aggregators for optimal reach.
                        </p>
                      </div>

                      {/* Learn More Link */}
                      {/* <div className="flex-shrink-0">
                        <button
                          type="button"
                          className="text-blue-600 text-sm hover:underline flex items-center gap-1"
                        >
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                          Learn more about GoCentriQ Publishers
                        </button>
                      </div> */}
                    </div>
                  </div>
                </div>
              </form>
            </Form>

            {/* Form Actions - Moved outside the form */}
            <div className="flex justify-end space-x-4 py-7 border-t border-gray-200 pl-12.5 pr-12.5" style={{ background: '#F8F8F8' }}>
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isLoading}
                className="px-6 py-2 border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Back
              </Button>
              <Button
                type="button"
                onClick={handleFormSubmission}
                disabled={
                  isLoading ||
                  validateCampaignMutation.isPending ||
                  !isSubmitEnabled
                }
                className="px-10 py-2 bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 cursor-pointer relative group"
                aria-disabled={
                  isLoading ||
                  validateCampaignMutation.isPending ||
                  !isSubmitEnabled
                }
              >
                {validateCampaignMutation.isPending ? 'Validating...' : isLoading ? 'Processing...' : (
                  <>
                    Review
                    <span className="text-white">→</span>
                  </>
                )}
                {/* Professional Tooltip for disabled Review button */}
                {(isLoading ||
                  validateCampaignMutation.isPending ||
                  !isSubmitEnabled) && (
                    <div
                      className="absolute left-1/2 -translate-x-1/2 -top-12 bg-gray-900 text-white text-xs rounded-lg px-4 py-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20 whitespace-nowrap border border-gray-700"
                      role="tooltip"
                      aria-label="Please calculate Matched Jobs before we Proceed Further"
                    >
                      <span className="font-semibold">Action Required:</span> Please calculate <span className="underline">Matched Jobs</span> before you can proceed to review and submit your campaign.
                    </div>
                  )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}