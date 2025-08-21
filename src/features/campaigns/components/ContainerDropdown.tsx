import React, { useState, useRef, useEffect, useMemo } from 'react';
import type { Control } from 'react-hook-form';
import { useFieldArray, useWatch } from 'react-hook-form';
import { Trash2, X } from 'lucide-react';
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { ReusableDropdown } from '@/components/ui/reusable-dropdown';
import type { CampaignSetupFormData } from '../types';
import { FIELD_OPERATOR_OPTIONS } from '../constants/options';
import { useS3FileUpload } from '@/common/hooks';

interface ContainerDropdownProps {
  control: Control<CampaignSetupFormData>;
  containerIndex: number;
  containerName: string;
  onRemove?: () => void;
  fieldOptions?: Array<{ value: string; label: string }>;
  setHasCalculated?: (value: boolean) => void; // Optional callback to set hasCalculated state
  selectFieldClassName?: string;
}

export const ContainerDropdown: React.FC<ContainerDropdownProps> = ({
  control,
  containerIndex,
  containerName: _containerName, // eslint-disable-line @typescript-eslint/no-unused-vars
  onRemove: _onRemove, // eslint-disable-line @typescript-eslint/no-unused-vars
  fieldOptions = [],// Default to empty array if not provided
  setHasCalculated,
  selectFieldClassName = "w-full max-w-[140px] h-[36px]"
}) => {
  const [isOpen] = useState(true); // Set to true by default
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { fields, append, remove } = useFieldArray({
    control,
    name: `containers.${containerIndex}.jobRules`
  });

  // Watch all rules for this container at once to avoid hook count changes
  const watchedRulesRaw = useWatch({
    control,
    name: `containers.${containerIndex}.jobRules`
  });

  const watchedRules = useMemo(() => watchedRulesRaw || [], [watchedRulesRaw]);

  // Ensure there's always at least one rule when dropdown opens
  useEffect(() => {
    if (isOpen && fields.length === 0) {
      append({
        field: '',
        operator: '',
        value: '',
        logicOperator: 'and',
      });
    }
  }, [isOpen, fields.length, append]);

  const addNewRule = (logicOperator: 'and' | 'or') => {
    if (setHasCalculated) setHasCalculated(false);
    append({
      field: '',
      operator: '',
      value: '',
      logicOperator: logicOperator,
    });
  };

  // Chips/tags state for multi-value input
  const [multiValueSets, setMultiValueSets] = useState<Record<number, Set<string>>>({});
  // File upload state for CSV
  const [uploadedCsvFiles, setUploadedCsvFiles] = useState<Record<number, { fileName: string; displayName?: string; s3Key: string; publicUrl: string } | null>>({});
  // Search terms state for filtering multi-value inputs
  const [searchTerms, setSearchTerms] = useState<Record<number, string>>({});
  
  // S3 upload hook
  const { uploadFile, isLoading: isUploadingToS3 } = useS3FileUpload();

  const updateMultiValueSet = (ruleIndex: number, values: string[]) => {
    setMultiValueSets(prev => ({
      ...prev,
      [ruleIndex]: new Set(values.filter((v: string) => v.trim() !== ''))
    }));
  };

  const updateSearchTerm = (ruleIndex: number, term: string) => {
    setSearchTerms(prev => ({
      ...prev,
      [ruleIndex]: term
    }));
  };

  // Handle CSV file upload to S3
  const handleCsvUpload = async (ruleIndex: number, file: File, fieldProps: { onChange: (val: string) => void }) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      alert('Please select a CSV file');
      return;
    }

    try {
      // Upload file to S3
      const result = await uploadFile(file);
      
      // Store the uploaded file information
      setUploadedCsvFiles(prev => ({
        ...prev,
        [ruleIndex]: {
          fileName: file.name,
          displayName: result.displayName, // Parsed filename for display
          s3Key: result.key,
          publicUrl: result.publicUrl
        }
      }));

      // Set the public URL as the field value instead of parsed CSV content or manual entries
      fieldProps.onChange(result.publicUrl);
      
      // Clear any existing manual entries since we're using CSV now
      setMultiValueSets(prev => ({
        ...prev,
        [ruleIndex]: new Set()
      }));

    } catch (error) {
      console.error('Failed to upload CSV to S3:', error);
      alert('Failed to upload CSV file. Please try again.');
    }
  };

  // Remove uploaded CSV file
  const removeCsvFile = (ruleIndex: number, fieldProps: { onChange: (val: string) => void }) => {
    setUploadedCsvFiles(prev => ({
      ...prev,
      [ruleIndex]: null
    }));
    fieldProps.onChange('');
  };

  const removeMultiValueEntry = (ruleIndex: number, entry: string, fieldProps: { onChange: (val: string) => void }) => {
    const currentSet = multiValueSets[ruleIndex] || new Set();
    const newSet = new Set(Array.from(currentSet).filter((v: string) => v !== entry));
    setMultiValueSets(prev => ({ ...prev, [ruleIndex]: newSet }));
    fieldProps.onChange(Array.from(newSet).join(','));
  };

  useEffect(() => {
    fields.forEach((_, ruleIndex) => {
      const selectedOperator = watchedRules[ruleIndex]?.operator;
      const selectedField = watchedRules[ruleIndex]?.field;
      const isJobCodeField = selectedField &&
        (selectedField === 'CQ_JobID' || selectedField === 'JobCode' || selectedField === 'jobId');
      // Multi-value input for 'in' and 'notin' operators - only for JobCode fields
      // Only process manual entries if no CSV file is uploaded
      if (selectedOperator && isJobCodeField &&
        (selectedOperator.toLowerCase() === 'in' || selectedOperator.toLowerCase() === 'notin') &&
        !uploadedCsvFiles[ruleIndex]) {
        const rawValue = watchedRules[ruleIndex]?.value || '';
        // Only process if the value doesn't look like a URL (manual entries)
        if (!rawValue.startsWith('http')) {
          const entries = rawValue.split(',').map((v: string) => v.trim()).filter((v: string) => v !== '');
          updateMultiValueSet(ruleIndex, entries);
        }
      }
    });
  }, [fields, watchedRules, uploadedCsvFiles]);

  return (
    <div className="w-full" ref={dropdownRef}>
      {/* ...existing code... */}
      {/* Rule Builder Form Content - Takes Dedicated Space */}
      {isOpen && (
        <div className="mt-4 bg-white border border-gray-300 rounded-md shadow-sm p-4 sm:p-6 w-full">
          {/* ...existing code... */}
          {fields.map((field, ruleIndex) => (
            <div key={field.id} className="relative mb-4">
              {/* Logic Operator Label for subsequent rules - positioned on the left side */}
            <div className="flex flex-wrap gap-2 sm:gap-3 items-start sm:items-start mb-3 w-full">
              {/* Select Field FormField - Equal width */}
              {/* Add flex-wrap for responsive wrapping */}
              {/* ...existing code... */}
              {/* Add flex-wrap to the flex row */}
              <div className="w-full sm:flex-1 flex flex-wrap">
                  <FormField
                    control={control}
                    name={`containers.${containerIndex}.jobRules.${ruleIndex}.field`}
                    render={({ field: fieldProps }) => (
                      <FormItem className="w-full">
                        <FormControl>
                          <ReusableDropdown
                            value={fieldProps.value || ''}
                            onChange={fieldProps.onChange}
                            options={fieldOptions.some(opt => opt.value === '') ? fieldOptions : [{ value: '', label: 'Select Field' }, ...fieldOptions]}
                            placeholder="Field"
                            className={selectFieldClassName}
                            name={fieldProps.name}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                {/* Operators FormField - Equal width */}
                <div className="w-full sm:flex-1">
                  <FormField
                    control={control}
                    name={`containers.${containerIndex}.jobRules.${ruleIndex}.operator`}
                    render={({ field: fieldProps }) => (
                      <FormItem>
                        <FormControl>
                          <div className="relative group">
                            <ReusableDropdown
                              value={fieldProps.value || ''}
                              onChange={fieldProps.onChange}
                              options={[{ value: '', label: 'Select Operator' }, ...FIELD_OPERATOR_OPTIONS]}
                              placeholder="Operator"
                              className="w-full h-[36px]"
                              name={fieldProps.name}
                            />
                            {/* Tooltip for long operator names */}
                            {fieldProps.value && (
                              <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                                {FIELD_OPERATOR_OPTIONS.find(opt => opt.value === fieldProps.value)?.label || fieldProps.value}
                              </div>
                            )}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                {/* Enter Value FormField - Equal width */}
                <div className="w-full sm:flex-1">
                  <FormField
                    control={control}
                    name={`containers.${containerIndex}.jobRules.${ruleIndex}.value`}
                    render={({ field: fieldProps }) => {
                      const selectedOperator = watchedRules[ruleIndex]?.operator;
                      const selectedField = watchedRules[ruleIndex]?.field;
                      const isJobCodeField = selectedField &&
                        (selectedField === 'CQ_JobID' || selectedField === 'JobCode' || selectedField === 'jobId');
                      const isMultiValue = selectedOperator && isJobCodeField &&
                        (selectedOperator.toLowerCase() === 'in' || selectedOperator.toLowerCase() === 'notin');
                      const valueSet: Set<string> = multiValueSets[ruleIndex] || new Set();
                      return (
                        <FormItem>
                          <FormControl>
                            {isMultiValue ? (
                              <div className="relative w-full group">
                                {/* Show uploaded CSV file info or multi-value input */}
                                {uploadedCsvFiles[ruleIndex] ? (
                                  // CSV File Display
                                  <div className="flex items-center justify-between px-3 py-2 border border-green-300 rounded-md bg-green-50 text-sm min-h-[36px]">
                                    <div className="flex items-center gap-2">
                                      {/* <Upload className="w-4 h-4 text-green-600" /> */}
                                      <span className="text-green-800 font-medium">
                                        <a 
                                          href={uploadedCsvFiles[ruleIndex]?.publicUrl} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="text-blue-600 underline hover:text-blue-800"
                                        >
                                          {uploadedCsvFiles[ruleIndex]?.displayName || uploadedCsvFiles[ruleIndex]?.fileName}
                                        </a>
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => removeCsvFile(ruleIndex, fieldProps)}
                                      className="text-red-500 hover:text-red-700 p-1"
                                      title="Remove CSV file"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                ) : fieldProps.value && fieldProps.value.startsWith('http') ? (
                                  // Display AWS S3 URL from existing data (e.g., loaded from saved form)
                                  <div className="flex items-center justify-between px-3 py-2 border border-blue-300 rounded-md bg-blue-50 text-sm min-h-[36px]">
                                    <div className="flex items-center gap-2">
                                      {/* <Upload className="w-4 h-4 text-blue-600" /> */}
                                      <span className="text-blue-800 font-medium">
                                         <a 
                                          href={fieldProps.value} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="text-blue-600 underline hover:text-blue-800"
                                        >
                                          {(() => {
                                            // Extract display name from URL
                                            const urlParts = fieldProps.value.split('/');
                                            const lastPart = urlParts[urlParts.length - 3] || urlParts[urlParts.length - 1];
                                            return lastPart.split('-')[0] || 'CSV File';
                                          })()}
                                        </a>
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => fieldProps.onChange('')}
                                      className="text-red-500 hover:text-red-700 p-1"
                                      title="Remove CSV file"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                ) : (
                                  // Regular multi-value input
                                  <div
                                    className="flex flex-wrap items-start px-3 py-2 border border-gray-300 rounded-md focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 text-sm min-h-[36px] bg-white gap-1 overflow-hidden"
                                    style={{ width: '100%', boxSizing: 'border-box' }}
                                  >
                                    {/* Chips/tags inside input with search filtering */}
                                    {(() => {
                                      const searchTerm = searchTerms[ruleIndex] || '';
                                      const filteredValues = Array.from(valueSet).filter(value => 
                                        value.toLowerCase().includes(searchTerm.toLowerCase())
                                      );
                                      const displayValues = searchTerm ? filteredValues.slice(0, 4) : Array.from(valueSet);
                                      
                                      return (
                                        <>
                                          {/* Chips/tags inside input, wrap to new lines if needed */}
                                          {displayValues.slice(0, searchTerm ? 4 : 3).map((entry) => (
                                            <span key={entry} className="flex items-center bg-gray-100 border border-gray-300 rounded px-2 py-1 text-xs text-gray-800 whitespace-nowrap max-w-[100px]">
                                              <span className="truncate">{entry}</span>
                                              <button
                                                type="button"
                                                className="ml-1 text-gray-500 hover:text-red-500 flex-shrink-0"
                                                onClick={() => removeMultiValueEntry(ruleIndex, entry, fieldProps)}
                                                tabIndex={-1}
                                                aria-label={`Remove ${entry}`}
                                              >
                                                <span className="inline-block border border-gray-300 rounded bg-white px-0.5 text-xs text-red-500">×</span>
                                              </button>
                                            </span>
                                          ))}
                                          {!searchTerm && valueSet.size > 3 && (
                                            <span className="flex items-center bg-blue-100 border border-blue-300 rounded px-2 py-1 text-xs text-blue-800 whitespace-nowrap cursor-help" title={`${valueSet.size - 3} more items: ${Array.from(valueSet).slice(3).join(', ')}`}>
                                              +{valueSet.size - 3}
                                            </span>
                                          )}
                                          {searchTerm && filteredValues.length === 0 && (
                                            <span className="flex items-center bg-gray-100 border border-gray-300 rounded px-2 py-1 text-xs text-gray-500 whitespace-nowrap">
                                              No matches found
                                            </span>
                                          )}
                                          {/* Clear All Button - show when there are multiple values */}
                                          {valueSet.size > 0 && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                updateMultiValueSet(ruleIndex, []);
                                                fieldProps.onChange('');
                                                updateSearchTerm(ruleIndex, '');
                                              }}
                                              className="flex items-center bg-red-50 border border-red-300 rounded px-2 py-1 text-xs text-red-600 hover:bg-red-100 hover:text-red-700 transition-colors whitespace-nowrap cursor-pointer z-10 relative"
                                              title="Clear all entries"
                                              style={{ pointerEvents: 'auto' }}
                                            >
                                              Clear All
                                            </button>
                                          )}
                                        </>
                                      );
                                    })()}
                                    {/* Editable input area with search and paste functionality */}
                                    <input
                                      type="text"
                                      className="flex-1 outline-none border-none bg-transparent text-sm min-w-[60px] placeholder:text-gray-500 placeholder:font-normal"
                                      style={{ minWidth: '60px', maxWidth: '100%' }}
                                      placeholder={valueSet.size === 0 ? "Enter JobCode and press Enter, paste from Excel (up to 10,008), or upload CSV" : "Search or add JobCode"}
                                      value={searchTerms[ruleIndex] || ''}
                                      onChange={(e) => {
                                        updateSearchTerm(ruleIndex, e.target.value);
                                      }}
                                      onKeyDown={e => {
                                        // Handle Enter key to add single JobCode
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          const input = e.target as HTMLInputElement;
                                          const newValue = input.value.trim();

                                          if (newValue && !valueSet.has(newValue)) {
                                            // Check if we're at the limit
                                            if (valueSet.size >= 10008) {
                                              updateSearchTerm(ruleIndex, '⚠️ Maximum limit of 10,008 entries reached');
                                              setTimeout(() => {
                                                updateSearchTerm(ruleIndex, '');
                                              }, 3000);
                                              return;
                                            }
                                            
                                            // Add the new value to the set
                                            const currentValues = Array.from(valueSet);
                                            const updatedValues = [...currentValues, newValue];
                                            updateMultiValueSet(ruleIndex, updatedValues);
                                            fieldProps.onChange(updatedValues.join(','));
                                            updateSearchTerm(ruleIndex, ''); // Clear search
                                          } else if (valueSet.has(newValue)) {
                                            // Show feedback that value already exists
                                            input.style.borderColor = '#ef4444';
                                            input.style.backgroundColor = '#fef2f2';
                                            setTimeout(() => {
                                              input.style.borderColor = '';
                                              input.style.backgroundColor = '';
                                            }, 1000);
                                          }
                                        }
                                        // Handle Escape key to clear search
                                        if (e.key === 'Escape') {
                                          updateSearchTerm(ruleIndex, '');
                                        }
                                      }}
                                      onPaste={e => {
                                        e.preventDefault();
                                        const pasted = e.clipboardData.getData('text');
                                        if (pasted) {
                                          // Get existing values from the current set
                                          const existingValues = Array.from(valueSet);
                                          // Enhanced parsing for Excel paste scenarios
                                          const newEntries = pasted
                                            .split(/[,\n\r\t|;]/) // Split by comma, newline, carriage return, tab, pipe, or semicolon
                                            .map((v: string) => v.trim())
                                            .filter((v: string) => v !== '' && v !== '\n' && v !== '\r')
                                            // Remove any quotes that might come from Excel
                                            .map((v: string) => v.replace(/^["']|["']$/g, ''))
                                            .filter((v: string) => v !== '');
                                          
                                          if (newEntries.length > 0) {
                                            // Merge existing and new values, removing duplicates
                                            const allValues = [...existingValues, ...newEntries];
                                            const uniqueValues = Array.from(new Set(allValues));
                                            
                                            // Enforce limit of 10,000 total entries
                                            const limitedValues = uniqueValues.slice(0, 10008);
                                            const wasLimited = uniqueValues.length > 10008;
                                            
                                            // Update the state and form
                                            updateMultiValueSet(ruleIndex, limitedValues);
                                            fieldProps.onChange(limitedValues.join(','));
                                            
                                            // Show feedback
                                            const addedCount = limitedValues.length - existingValues.length;
                                            if (addedCount > 0) {
                                              let message = `✓ Added ${addedCount} values from Excel`;
                                              if (wasLimited) {
                                                message = `✓ Added ${addedCount} values (limited to 10,000 total)`;
                                              }
                                              updateSearchTerm(ruleIndex, message);
                                              setTimeout(() => {
                                                updateSearchTerm(ruleIndex, '');
                                              }, 3000);
                                            }
                                          }
                                        }
                                      }}
                                    />
                                  </div>
                                )}
                                
                                {/* CSV Upload Button - positioned below the input field */}
                                {!uploadedCsvFiles[ruleIndex] && !fieldProps.value?.startsWith('http') && (
                                  <div className="w-full mt-2 flex flex-col items-end">
                                    <div className="flex items-center gap-2 text-xs text-gray-500 w-auto">
                                      <span className="text-gray-400">or</span>
                                      <input
                                        type="file"
                                        accept=".csv"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleCsvUpload(ruleIndex, file, fieldProps);
                                            // Clear the input so the same file can be selected again
                                            e.target.value = '';
                                          }
                                        }}
                                        className="hidden"
                                        id={`csv-upload-${containerIndex}-${ruleIndex}`}
                                        disabled={isUploadingToS3}
                                      />
                                      <label
                                        htmlFor={`csv-upload-${containerIndex}-${ruleIndex}`}
                                        className={`flex items-center gap-1 px-2 py-1 text-xs border rounded cursor-pointer transition-colors ${
                                          isUploadingToS3
                                            ? 'border-gray-300 text-gray-400 bg-gray-50 cursor-not-allowed'
                                            : 'border-blue-300 text-blue-600 bg-blue-50 hover:bg-blue-100'
                                        }`}
                                      >
                                        {/* <Upload className="w-3 h-3" /> */}
                                        {isUploadingToS3 ? 'Uploading...' : 'Upload CSV'}
                                      </label>
                                    </div>
                                  </div>
                                )}
                                {/* Helper text for JobCode fields */}

                              </div>
                            ) : (
                              <div className="relative group">
                                <Input
                                  {...fieldProps}
                                  placeholder="Enter value"
                                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm h-[36px] truncate placeholder:text-gray-500 placeholder:font-normal"
                                />
                                {/* Tooltip for long values */}
                                {fieldProps.value && fieldProps.value.length > 20 && (
                                  <div className="absolute bottom-full left-0 mb-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                                    {fieldProps.value}
                                  </div>
                                )}
                              </div>
                            )}
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />
                </div>
                {/* Logic Operator FormField - Equal width for buttons */}
                <div className="w-full sm:w-[100px] flex-shrink-0">
                  <FormField
                    control={control}
                    name={`containers.${containerIndex}.jobRules.${ruleIndex}.logicOperator`}
                    render={({ field: fieldProps }) => {
                      // Check if all required fields are filled
                      const ruleValue = watchedRules[ruleIndex]?.value;
                      const hasValue = ruleValue && (
                        (typeof ruleValue === 'string' && ruleValue.trim() !== '') ||
                        (Array.isArray(ruleValue) && ruleValue.length > 0)
                      );
                      const isRuleComplete = watchedRules[ruleIndex]?.field && watchedRules[ruleIndex]?.operator && hasValue;
                      // Check if this is the last rule in the container
                      const isLastRule = ruleIndex === watchedRules.length - 1;

                      return (
                        <FormItem className="w-full">
                          <FormControl>
                            <div className="flex gap-1 h-[36px] w-full">
                              <button
                                type="button"
                                onClick={() => {
                                  fieldProps.onChange('and');
                                  // Only add new rule if this is the last rule and it's complete
                                  if (isLastRule && isRuleComplete) {
                                    addNewRule('and');
                                  }
                                }}
                                disabled={!isRuleComplete}
                                className={`px-2 py-1 border rounded text-xs h-full flex-1 flex items-center justify-center transition-colors ${!isRuleComplete
                                  ? 'border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed'
                                  : fieldProps.value === 'and'
                                    ? 'border-blue-500 text-blue-600 bg-blue-50'
                                    : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                                  }`}
                                title="Add AND condition"
                              >
                                And
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  fieldProps.onChange('or');
                                  // Only add new rule if this is the last rule and it's complete
                                  if (isLastRule && isRuleComplete) {
                                    addNewRule('or');
                                  }
                                }}
                                disabled={!isRuleComplete}
                                className={`px-2 py-1 border rounded text-xs h-full flex-1 flex items-center justify-center transition-colors ${!isRuleComplete
                                  ? 'border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed'
                                  : fieldProps.value === 'or'
                                    ? 'border-blue-500 text-blue-600 bg-blue-50'
                                    : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                                  }`}
                                title="Add OR condition"
                              >
                                Or
                              </button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />
                </div>
                {/* Remove Rule Button - Better responsive width */}
                <div className="flex-shrink-0 w-[36px] flex justify-center items-center">
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(ruleIndex)}
                      className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md h-[36px] w-[36px] flex items-center justify-center"
                      title="Remove rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              {/* ...existing code... */}
            </div>
          ))}
          {/* ...existing code... */}
        </div>
      )}
      {/* ...existing code... */}
    </div>
  );
};