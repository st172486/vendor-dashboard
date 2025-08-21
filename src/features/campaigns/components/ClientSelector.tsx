import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface ClientSelectorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function ClientSelector({ value, onChange, placeholder = "Select a client" }: ClientSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Mock client data - in a real app, this would come from an API
  const clients = [
    { id: 'globaltech', name: 'GlobalTech Solutions' },
    { id: 'techcorp', name: 'TechCorp Inc' },
    { id: 'innovate', name: 'InnovateTech' },
  ];

  const selectedClient = clients.find(client => client.id === value);

  const handleSelect = (clientId: string) => {
    onChange(clientId);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 flex items-center justify-between"
      >
        <span className={selectedClient ? 'text-gray-900' : 'text-gray-500'}>
          {selectedClient ? selectedClient.name : placeholder}
        </span>
        <ChevronDown className="w-4 h-4 text-gray-400" />
      </button>

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg">
          {clients.map((client) => (
            <button
              key={client.id}
              type="button"
              onClick={() => handleSelect(client.id)}
              className="w-full px-3 py-2 text-left hover:bg-gray-50 focus:outline-none focus:bg-gray-50 first:rounded-t-md last:rounded-b-md"
            >
              {client.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}