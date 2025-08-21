import React, { useState, useMemo, useEffect } from 'react';
import type { GetMatchedJobsRequest } from '@/features/client-management/types';
import type { Control } from 'react-hook-form';
import { useFieldArray, useWatch, useFormContext } from 'react-hook-form';
import type { CampaignSetupFormData } from '../types';
import { ContainerDropdown } from './ContainerDropdown';
import { useFeedValidation } from '@/features/client-management/hooks/useFeedValidation';
import { useClients } from '@/features/client-management/hooks/useClients';
import { useQueryClient } from '@tanstack/react-query';
import type { CampaignRuleGroup } from '../types';
import { useFormState } from '@/contexts/FormStateContext';

// Static list of GoCentriQ System Fields for dropdown display
const CENTRIQ_SYSTEM_FIELDS = [
  { name: 'JobTitle', key: 'Title' },
  { name: 'JobDescription', key: 'Description' },
  { name: 'ApplyURL', key: 'ApplyUrl' },
  { name: 'JobID', key: 'JobCode' },
  { name: 'LocationState', key: 'State' },
  { name: 'LocationCity', key: 'City' },
  { name: 'SalaryMin', key: 'MinSalary' },
  { name: 'SalaryMax', key: 'MaxSalary' },
  { name: 'CostPerClick', key: 'CostPerClick' },
  { name: 'CostPerApplicant', key: 'CostPerApplicant' },
  { name: 'CountryCode', key: 'CountryCode' },
  { name: 'Client', key: 'Client' },
  { name: 'Location', key: 'Location' },
  { name: 'ZipCode', key: 'ZipCode' },
  { name: 'CampaignInfo', key: 'CampaignInfo' },
];


interface RuleBuilderProps {
  control: Control<CampaignSetupFormData, unknown, CampaignSetupFormData>;
  setMatchedJobsData?: (data: { count: number; totalJobCount: number } | null) => void;
  setHasCalculated?: (hasCalculated: boolean) => void;
  onRulesChange?: (hasRule: boolean) => void;
  hasCalculated?: boolean;
  setSubmitEnabled?: (enabled: boolean) => void;
  isFromClientCreation?: boolean;
  clientData?: { feedUrl?: string };
  setHasOneCompleteRule?: (hasRule: boolean) => void;
}

export const RuleBuilder: React.FC<RuleBuilderProps> = ({ control, setMatchedJobsData, setHasCalculated, hasCalculated, setSubmitEnabled, isFromClientCreation, clientData, setHasOneCompleteRule }) => {
  // Top-level hooks
  const queryClient = useQueryClient();
  const { data: clientsData } = useClients();
  const { formState } = useFormState()
  // Watch the selected client to get field mappings
  const selectedClient = useWatch({
    control,
    name: "client"
  });
  // Use useWatch for campaignName to ensure it's always up-to-date
  // If editing, fetch campaign data and trigger matched-jobs query
  useEffect(() => {
    if (isFromClientCreation) return;
    const urlParams = new URLSearchParams(window.location.search);
    const campaignIdFromUrl = urlParams.get('campaignId');
    const campaignData = queryClient.getQueryData(["campaign", campaignIdFromUrl]) as { containerRuleGroups?: { containers: CampaignRuleGroup[]; containerOperation: string }; clientId?: string } | undefined;
    const formCampaignData = formState.campaignData as CampaignSetupFormData | null
    const formContainersPayload = formCampaignData?.containers?.map((container) => ({
      rules: container.jobRules?.map((rule) => ({
        field: rule.field ?? '',
        operation: rule.operator ?? '',
        value: rule.value ?? '',
        values: rule.value ? [rule.value] : [],
      })) || [],
      operation: (() => {
        const ruleOperations = container.jobRules?.slice(1).map(rule => rule.logicOperator || 'and') || [];
        return ruleOperations.includes('or') ? 'Or' : 'And';
      })(),
    }));
    const formContainerOperations = watchedContainers.slice(1).map(container => container.logicOperator || 'and');
    const formContainerOperation = formContainerOperations.includes('or') ? 'Or' : 'And';


    if (campaignIdFromUrl && campaignData) {
      // Editing existing campaign - use campaign data
      if (campaignData && campaignData.containerRuleGroups) {
        const containerRuleGroups = campaignData.containerRuleGroups;
        const containersPayload = containerRuleGroups.containers;
        const containerOperation = containerRuleGroups.containerOperation ?? 'And';

        const clientId = campaignData?.clientId;

        const requestPayload: GetMatchedJobsRequest = {
          containers: formContainersPayload || containersPayload,
          containerOperation: formContainerOperation || containerOperation,
          ...(clientId ? { clientId } : {})
        };
        setMatchedJobsRequest(requestPayload);
      }
    } else {
      // Creating new campaign - set up default/empty request for API call
      const selectedClientId = selectedClient ? clientsData?.clients?.find(c => c.name === selectedClient)?.id : undefined;
      const defaultRequestPayload: GetMatchedJobsRequest = {
        containers: formContainersPayload || [],
        containerOperation: formContainerOperation || 'And',
        ...(selectedClientId ? { clientId: selectedClientId } : {})
      };
      if (selectedClientId) {
        setMatchedJobsRequest(defaultRequestPayload);
      }
    }
  }, [selectedClient]);
  const { setValue } = useFormContext<CampaignSetupFormData>();
  const [matchedJobsRequest, setMatchedJobsRequest] = useState<GetMatchedJobsRequest | undefined>();
  const { fields: containers, append, remove } = useFieldArray({
    control,
    name: "containers"
  });

  // Watch all containers to check if at least one has a complete rule
  const watchedContainers = useWatch({
    control,
    name: "containers"
  }) || [];

  // Get field mapping options from GoCentriQ System Fields
  const fieldMappingOptions = useMemo(() => {
    if (!selectedClient || !clientsData?.clients) {
      // Return all GoCentriQ system fields if no client is selected
      const defaultOptions: { value: string; label: string }[] = [];
      CENTRIQ_SYSTEM_FIELDS.forEach((systemField) => {
        defaultOptions.push({
          value: systemField.key,
          label: systemField.name
        });
      });
      return defaultOptions;
    }

    const client = clientsData.clients.find(c => c.name === selectedClient);
    if (!client?.feedMappingTags) {
      return [{ value: '', label: 'Select Field...' }];
    }

    // Create options from GoCentriQ System Fields that are mapped in the client's feed
    const options = [{ value: '', label: 'Select Field...' }];

    CENTRIQ_SYSTEM_FIELDS.forEach((systemField) => {
      // Check if this system field is mapped in the client's feed
      const isMapped = Object.keys(client.feedMappingTags).includes(systemField.key);


      if (isMapped) {
        options.push({
          value: systemField.key, // Use the key for API calls
          label: systemField.name  // Display the GoCentriQ field name
        });
      }
    });
    return options;
  }, [selectedClient, clientsData?.clients]);

  // Check if the LAST container has at least one complete rule
  const lastContainer = watchedContainers[watchedContainers.length - 1];
  const lastContainerHasCompleteRule = lastContainer?.jobRules?.some((rule: { field?: string; operator?: string; value?: string }) =>
    rule?.field && rule?.operator && rule?.value && rule?.value.trim() !== ''
  );

  // Check if ALL added rules are completely filled (no empty or partial rules allowed)
  const allAddedRulesAreComplete = watchedContainers.every((container) =>
    container.jobRules?.every((rule: { field?: string; operator?: string; value?: string }) => {
      // Every rule must be completely filled - no empty or partial rules allowed
      return rule?.field && rule.field !== '' &&
        rule?.operator && rule.operator !== '' &&
        rule?.value && rule.value.trim() !== '';
    }) || false
  );

  // Check if there's at least one rule added
  // Only consider a rule 'added' if at least one rule is fully filled (field, operator, value all non-empty)
  const hasAtLeastOneCompleteRule = watchedContainers.some((container) =>
    container.jobRules && container.jobRules.some((rule) =>
      rule.field && rule.field !== '' &&
      rule.operator && rule.operator !== '' &&
      rule.value && rule.value.trim() !== ''
    )
  );

  // Notify parent when rules are added/removed
  useEffect(() => {
    setHasCalculated?.(false);
    setHasOneCompleteRule?.(hasAtLeastOneCompleteRule);
  }, [hasAtLeastOneCompleteRule]);

  // Re-enable Calculate button when any rule field/operator/value changes
  useEffect(() => {
    if (hasCalculated) {
      setHasCalculated?.(false);
    }
    // eslint-disable-next-line
  }, [JSON.stringify(watchedContainers)]);

  const addNewContainer = (logicOperator: 'and' | 'or') => {
    if (!lastContainerHasCompleteRule) return; // Prevent adding if last container doesn't have complete rules
    if (containers.length >= 10) return; // Prevent adding more than 10 containers
    const newContainerNumber = containers.length + 1;
    append({
      id: `container${newContainerNumber}`,
      name: `Container ${newContainerNumber}`,
      logicOperator: logicOperator || 'and', // Ensure we always have a default
      jobRules: [{
        field: '',
        operator: '',
        value: '',
        logicOperator: 'and',
      }],
    });
  };

  const { useGetMatchedJobs } = useFeedValidation();
  const emptyRequest: GetMatchedJobsRequest = { containers: [], containerOperation: 'And' };
  const { data, isLoading, refetch } = useGetMatchedJobs(matchedJobsRequest ?? emptyRequest);

  // Calculate button should be disabled if:
  // 1. No rules exist, OR
  // 2. Not all added rules are completely filled, OR  
  // 3. Loading state
  const isCalculateDisabled = isLoading || !hasAtLeastOneCompleteRule || !allAddedRulesAreComplete || hasCalculated;

  useEffect(() => {
    if (setSubmitEnabled) {
      setSubmitEnabled(isCalculateDisabled || !hasAtLeastOneCompleteRule);
    }
  }, [isCalculateDisabled, hasAtLeastOneCompleteRule]);

  // Update parent component when matched jobs data changes
  useEffect(() => {
    setHasCalculated?.(true);
    if (data && typeof data.count === 'number' && typeof data.totalJobCount === 'number') {
      setMatchedJobsData?.({ count: data.count, totalJobCount: data.totalJobCount });
    } else {
      setMatchedJobsData?.(null);
    }
  }, [data, isLoading]);

  return (
    <div className="w-full space-y-4">
      {/* Multiple Containers */}
      <div
        className={`space-y-6 sm:space-y-8  px-4 sm:px-6 ${containers.length > 2 ? 'max-h-[400px] sm:max-h-[500px] overflow-y-auto pr-2 sm:pr-4' : ''}`}
      >
        {containers.map((container, index: number) => (
          <div key={container.id} className="w-full space-y-4">
            {/* Container Logic Operator Label for subsequent containers */}
            {index > 0 && (
              <div className="flex items-center justify-center mb-4 sm:mb-6 mt-4 sm:mt-6">
                <div className="flex-1 h-px bg-gray-300"></div>
                <div className="flex border border-gray-300 rounded mx-2 sm:mx-3 bg-white shadow-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setValue(`containers.${index}.logicOperator`, 'and');
                    }}
                    className={`px-2 sm:px-3 py-1 text-xs font-medium transition-colors duration-150 focus:outline-none ${(watchedContainers[index]?.logicOperator || 'and') === 'and'
                      ? 'bg-blue-500 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                      } rounded-l`}
                  >
                    And
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setValue(`containers.${index}.logicOperator`, 'or');
                    }}
                    className={`px-2 sm:px-3 py-1 text-xs font-medium transition-colors duration-150 focus:outline-none ${(watchedContainers[index]?.logicOperator || 'and') === 'or'
                      ? 'bg-blue-500 text-white'
                      : 'bg-white text-gray-600 hover:bg-gray-50'
                      } rounded-r`}
                  >
                    Or
                  </button>
                </div>
                <div className="flex-1 h-px bg-gray-300"></div>
              </div>
            )}
            {/* Container with Remove Button */}
            <div className="relative bg-gray-50 border border-gray-200 rounded-lg p-3 sm:p-4 w-full">
              <div className="flex justify-between items-center mb-2 flex-wrap gap-2">
                <span className="font-semibold text-gray-700 text-sm sm:text-base">{container.name}</span>
                {containers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="p-1 text-red-500 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 rounded flex-shrink-0"
                    title="Delete Container"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
              <div className="w-full">
                <ContainerDropdown
                  control={control}
                  containerIndex={index}
                  containerName={container.name}
                  onRemove={containers.length > 1 ? () => remove(index) : undefined}
                  fieldOptions={fieldMappingOptions}
                  setHasCalculated={setHasCalculated}
                />
              </div>
            </div>
          </div>
        ))}
        {/* Add Container Section - Outside all containers */}
        {containers.length < 10 && (
          <div className="border border-gray-300 bg-gray-50 rounded-md w-full" data-add-container>
            <div className="flex items-center justify-between pt-2.5 pl-4 sm:pl-7 pb-2.5 pr-4 sm:pr-6">
              <span className="text-sm font-medium text-gray-700">Add Container</span>
              <div className="flex gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    addNewContainer('and');
                    if (setHasCalculated) setHasCalculated(false);
                  }}
                  disabled={!lastContainerHasCompleteRule}
                  className={`px-2.5 sm:px-3 py-1.5 border rounded text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${!lastContainerHasCompleteRule
                    ? 'border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed'
                    : 'border-blue-500 text-blue-600 bg-blue-50 hover:bg-blue-100'
                    }`}
                  data-add-container
                >
                  And
                </button>
                <button
                  type="button"
                  onClick={() => { addNewContainer('or'); if (setHasCalculated) setHasCalculated(false); }}
                  disabled={!lastContainerHasCompleteRule}
                  className={`px-2.5 sm:px-3 py-1.5 border rounded text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${!lastContainerHasCompleteRule
                    ? 'border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed'
                    : 'border-gray-300 text-gray-600 bg-white hover:bg-gray-50'
                    }`}
                  data-add-container
                >
                  Or
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="mt-4 flex justify-center sm:justify-end px-4 sm:px-6">
        <button
          type="button"
          disabled={isCalculateDisabled}
          className={`w-full sm:w-auto px-6 sm:px-4 py-2 text-white text-sm rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-center gap-2 ${isCalculateDisabled
            ? 'bg-blue-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700'
            }`}
          onClick={() => {
            const containersPayload = watchedContainers.map((container) => ({
              rules: container.jobRules?.map((rule) => ({
                field: rule.field ?? '',
                operation: rule.operator ?? '',
                value: rule.value ?? '',
                values: rule.value ? [rule.value] : [],
              })) || [],
              operation: (() => {
                const ruleOperations = container.jobRules?.slice(1).map(rule => rule.logicOperator || 'and') || [];
                return ruleOperations.includes('or') ? 'Or' : 'And';
              })(),
            }));
            const containerOperations = watchedContainers.slice(1).map(container => container.logicOperator || 'and');
            const containerOperation = containerOperations.includes('or') ? 'Or' : 'And';
            // Determine clientId
            let clientId: string | undefined = undefined;
            if (isFromClientCreation && clientData?.feedUrl && queryClient) {
              const clientObj = clientsData?.clients?.find(c => c.name === selectedClient);
              clientId = clientObj?.id;
            } else if (selectedClient) {
              // Find the client object and use its id
              const clientObj = clientsData?.clients?.find(c => c.name === selectedClient);
              clientId = clientObj?.id;
            }
            const requestPayload: GetMatchedJobsRequest = {
              containers: containersPayload,
              containerOperation,
              ...(clientId ? { clientId } : {}),
            };
            setMatchedJobsRequest(requestPayload);
            setTimeout(() => {
              refetch();
            }, 0);
          }}
        >
          {isLoading && (
            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          )}
          {isLoading ? 'Calculating...' : 'Calculate'}
        </button>
      </div>
    </div>
  );
}