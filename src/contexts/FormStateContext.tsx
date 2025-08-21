import { createContext, useContext, useState, type ReactNode } from 'react';
import type { CampaignSetupFormData } from '@/features/campaigns/types';

// Define the field mapping type
export interface FieldMapping {
  centralField: string;
  feedField: string;
  isRequired: boolean;
}

// Define the client form data type
export interface ClientFormData {
  clientName: string;
  clientEmail?: string; // Make email optional
  country: string;
  timezone: string;
  feedUrl: string;
  fieldMappings?: FieldMapping[]; // Add field mappings to client data
}

// Define the form state type
interface FormState {
  clientData: ClientFormData | null;
  campaignData: Partial<CampaignSetupFormData> | null;
}

// Define the context type
interface FormStateContextType {
  formState: FormState;
  clientData: ClientFormData | null;
  setClientData: (data: ClientFormData) => void;
  setCampaignData: (data: Partial<CampaignSetupFormData>) => void;
  clearFormState: () => void;
  clearClientData: () => void;
  getInitialCampaignData: () => Partial<CampaignSetupFormData>;
}

// Create the context
const FormStateContext = createContext<FormStateContextType | undefined>(undefined);

// Provider component
export function FormStateProvider({ children }: { children: ReactNode }) {
  const [formState, setFormState] = useState<FormState>({
    clientData: null,
    campaignData: null,
  });

  const setClientData = (data: ClientFormData) => {
    setFormState(prev => ({
      ...prev,
      clientData: data,
    }));
  };

  const setCampaignData = (data: Partial<CampaignSetupFormData>) => {
    setFormState(prev => ({
      ...prev,
      campaignData: data,
    }));
  };

  const clearFormState = () => {
    setFormState({
      clientData: null,
      campaignData: null,
    });
  };

  const clearClientData = () => {
    setFormState(prev => ({
      ...prev,
      clientData: null,
    }));
  };

  const getInitialCampaignData = (): Partial<CampaignSetupFormData> => {
    const today = new Date().toISOString().split('T')[0];

    return {
      client: formState.clientData?.clientName || '',
      campaignName: '',
      campaignStartDate: today,
      campaignEndDate: '',
      runIndefinitely: false,
      totalCampaignBudget: 0,
      budgetThreshold: undefined,
      campaignGoals: [],
      benchmarkValues: {
        cpa: 0,
        cpc: 0,
      },
      containers: [{
        id: 'container1',
        name: 'Container 1',
        logicOperator: 'and',
        jobRules: [{
          field: '',
          operator: '',
          value: '',
          logicOperator: 'and',
        }],
      }],
      ...formState.campaignData,
    };
  };

  return (
    <FormStateContext.Provider
      value={{
        formState,
        clientData: formState.clientData,
        setClientData,
        setCampaignData,
        clearFormState,
        clearClientData,
        getInitialCampaignData,
      }}
    >
      {children}
    </FormStateContext.Provider>
  );
}

// Custom hook to use the form state context
export function useFormState() {
  const context = useContext(FormStateContext);
  if (context === undefined) {
    throw new Error('useFormState must be used within a FormStateProvider');
  }
  return context;
}