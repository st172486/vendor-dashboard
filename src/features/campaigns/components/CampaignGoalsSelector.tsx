import { useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

interface CampaignGoalsSelectorProps {
  value: string[];
  onChange: (value: string[]) => void;
}

export function CampaignGoalsSelector({ value, onChange }: CampaignGoalsSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Available campaign goals
  const goals = [
    'Expected CPAs',
    'Expected CPCs',
    'Lead Generation',
    'Brand Awareness',
    'Conversion Rate',
    'Traffic Growth',
  ];

  const handleToggleGoal = (goal: string) => {
    if (value.includes(goal)) {
      onChange(value.filter(g => g !== goal));
    } else {
      onChange([...value, goal]);
    }
  };

  const handleRemoveGoal = (goal: string) => {
    onChange(value.filter(g => g !== goal));
  };

  return (
    <div className="relative">
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="w-full min-h-[42px] px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 cursor-pointer"
      >
        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-1">
            {value.length === 0 ? (
              <span className="text-gray-500 font-normal">Select campaign goals</span>
            ) : (
              value.map((goal) => (
                <span
                  key={goal}
                  className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-md"
                >
                  {goal}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveGoal(goal);
                    }}
                    className="ml-1 h-3 w-3 rounded-full inline-flex items-center justify-center hover:bg-blue-200"
                  >
                    <X className="h-2 w-2" />
                  </button>
                </span>
              ))
            )}
          </div>
          <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
          {goals.map((goal) => (
            <button
              key={goal}
              type="button"
              onClick={() => handleToggleGoal(goal)}
              className={`w-full px-3 py-2 text-left hover:bg-gray-50 focus:outline-none focus:bg-gray-50 first:rounded-t-md last:rounded-b-md flex items-center justify-between ${value.includes(goal) ? 'bg-blue-50 text-blue-700' : 'text-gray-900'
                }`}
            >
              <span>{goal}</span>
              {value.includes(goal) && (
                <div className="w-4 h-4 bg-blue-600 rounded-sm flex items-center justify-center">
                  <div className="w-2 h-1 bg-white rounded-sm"></div>
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}