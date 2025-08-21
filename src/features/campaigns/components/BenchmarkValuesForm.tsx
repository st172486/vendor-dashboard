import React from 'react';
import { type Control, useWatch } from 'react-hook-form';
import { type UseFormSetValue, type FieldErrors } from 'react-hook-form';
import type { CampaignSetupFormData, BenchmarkValues } from '../types';
import { Input } from '@/components/ui/input';
import { FormItem, FormLabel, FormControl } from '@/components/ui/form';

interface BenchmarkValuesFormProps {
  control: Control<CampaignSetupFormData, unknown, CampaignSetupFormData>;
  setValue: UseFormSetValue<CampaignSetupFormData>;
  selectedGoals: string[];
  currencyCode?: string;
  errors?: FieldErrors<CampaignSetupFormData>;
}

const BENCHMARK_FIELD_LABELS: Record<keyof BenchmarkValues, string> = {
  cpa: 'CPA',
  cpc: 'CPC',
  cpl: 'CPL',
  cpm: 'CPM',
  ctr: 'CTR',
  cvr: 'CVR',
  qualifiedApplications: 'Qualified Applications',
  conversionsToHire: 'Conversions to Hire'
};

const goalToBenchmarkMap: Record<string, keyof BenchmarkValues> = {
  'Expected CPAs': 'cpa',
  'Expected CPCs': 'cpc',
  'Expected CTR': 'ctr',
  'Qualified Applications': 'qualifiedApplications',
  'Conversions to Hire': 'conversionsToHire'
};

const getFieldsForGoals = (goals: string[]): (keyof BenchmarkValues)[] => {
  const fields = goals
    .map(goal => goalToBenchmarkMap[goal])
    .filter(Boolean) as (keyof BenchmarkValues)[];

  return fields.length > 0 ? fields : ['cpa', 'cpc'];
};

const getCurrencySymbol = (currencyCode: string): string => {
  const currencySymbols: Record<string, string> = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'INR': '₹',
    'CAD': 'C$',
    'AUD': 'A$',
    'NZD': 'NZ$'
  };
  return currencySymbols[currencyCode] || '$';
};

export const BenchmarkValuesForm: React.FC<BenchmarkValuesFormProps> = ({
  control,
  setValue,
  selectedGoals,
  currencyCode = 'USD',
  errors
}) => {
  const benchmarkValues = useWatch({
    control,
    name: 'benchmarkValues'
  });

  const displayFields = getFieldsForGoals(selectedGoals);
  const currencySymbol = getCurrencySymbol(currencyCode);

  const renderField = (field: keyof BenchmarkValues) => {
    const config = {
      cpa: {
        placeholder: '0',
        description: '',
        prefix: currencySymbol
      },
      cpc: {
        placeholder: '0',
        description: '',
        prefix: currencySymbol
      },
      cpl: {
        placeholder: '0',
        description: '',
        prefix: currencySymbol
      },
      cpm: {
        placeholder: '0',
        description: '',
        prefix: currencySymbol
      },
      ctr: {
        placeholder: '0',
        description: '',
        prefix: ''
      },
      cvr: {
        placeholder: '0',
        description: '',
        prefix: ''
      },
      qualifiedApplications: {
        placeholder: '0',
        description: '',
        prefix: ''
      },
      conversionsToHire: {
        placeholder: '0',
        description: '',
        prefix: ''
      }
    }[field];

    if (!config) return null;

    // Get error message for this specific field
    const fieldError = errors?.benchmarkValues?.[field]?.message;

    return (
      <FormItem key={field} className="flex flex-col">
        <FormLabel className="text-sm font-medium text-gray-700">
          {BENCHMARK_FIELD_LABELS[field]}
        </FormLabel>
        <div className="relative">
          {config.prefix && (
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
              {config.prefix}
            </span>
          )}
          <FormControl>
            <Input
              name={`benchmarkValues.${field}`}
              type="number"
              step="0.01"
              placeholder={config.placeholder}
              className={`${config.prefix
                ? currencyCode === 'NZD'
                  ? 'pl-12'
                  : currencyCode === 'CAD' || currencyCode === 'AUD'
                    ? 'pl-10'
                    : 'pl-8'
                : 'pl-3'
                } border ${fieldError ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-blue-500'} rounded-md focus:ring-2 focus:border-transparent h-8 w-24 bg-white`}
              onChange={(e) => {
                const inputValue = e.target.value;
                if (inputValue === '') {
                  setValue(`benchmarkValues.${field}`, undefined);
                } else {
                  const numericValue = parseFloat(inputValue);
                  if (!isNaN(numericValue) && numericValue >= 0) {
                    setValue(`benchmarkValues.${field}`, numericValue);
                  }
                }
              }}
              value={benchmarkValues[field] !== undefined ? benchmarkValues[field] : ''}
            />
          </FormControl>
        </div>
        {/* Display error message directly below the input */}
        <div className="min-h-[1.25rem]">
          {fieldError && (
            <div className="text-red-500 text-sm mt-1 text-left">
              {fieldError}
            </div>
          )}
        </div>
        {config.description && (
          <p className="text-xs text-gray-500 mt-1">{config.description}</p>
        )}
      </FormItem>
    );
  };

  return (
    <div className="flex flex-wrap gap-4">
      {displayFields.map(field => (
        <div key={field} className="flex-shrink-0">
          {renderField(field)}
        </div>
      ))}
    </div>
  );
};