# API Error Components

A comprehensive set of reusable error components for handling API failures across the application.

## Components

### 1. `ApiErrorBoundary` - Basic Error Component
The foundation component with full customization options.

```tsx
import { ApiErrorBoundary } from '@/components/common/error';

<ApiErrorBoundary
  error={error}
  message="Custom error message"
  showRetry={true}
  showGoHome={false}
  onRetry={() => refetch()}
  onGoHome={() => navigate('/')}
  size="md"
  className="my-custom-class"
/>
```

### 2. `TypedApiError` - Predefined Error Types
Shows different UI based on error type with appropriate icons and messages.

```tsx
import { TypedApiError } from '@/components/common/error';

<TypedApiError
  errorType="network"  // 'network' | 'server' | 'unauthorized' | 'timeout' | 'validation' | 'not-found' | 'generic'
  customMessage="Custom message (optional)"
  onRetry={() => refetch()}
  showGoHome={true}
  size="md"
/>
```

### 3. `SmartApiError` - Auto-detecting Error Component
Automatically determines error type from the error object.

```tsx
import { SmartApiError } from '@/components/common/error';

<SmartApiError
  error={error}  // Any error object
  onRetry={() => refetch()}
  customMessage="Override message (optional)"
  showGoHome={true}
  homePath="/dashboard"
  size="md"
/>
```

## Usage Examples

### Basic Usage in Campaign Components
```tsx
// In CampaignsDashboard.tsx
const { data, isLoading, error } = useCampaignsWithStats(filters);

if (error) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <SmartApiError
          error={error}
          onRetry={() => window.location.reload()}
          customMessage="Failed to load campaigns. Please try again."
          showGoHome={true}
          homePath="/dashboard"
        />
      </div>
    </div>
  );
}
```

### Different Error Scenarios
```tsx
// Network error
<TypedApiError errorType="network" onRetry={refetch} />

// Server error
<TypedApiError errorType="server" onRetry={refetch} />

// Unauthorized
<TypedApiError errorType="unauthorized" showGoHome={true} />

// Custom error
<ApiErrorBoundary
  message="Something specific went wrong"
  showRetry={true}
  onRetry={handleRetry}
/>
```

### With React Query
```tsx
const { data, error, refetch } = useQuery({
  queryKey: ['campaigns'],
  queryFn: fetchCampaigns,
});

if (error) {
  return (
    <SmartApiError
      error={error}
      onRetry={() => refetch()}
      showGoHome={true}
    />
  );
}
```

## Error Types

| Type | Icon | Default Message | Retry Button |
|------|------|----------------|--------------|
| `network` | Wifi | "Please check your internet connection and try again." | ✅ |
| `server` | Server | "Our servers are experiencing issues. Please try again later." | ✅ |
| `unauthorized` | Shield | "You don't have permission to access this resource." | ❌ |
| `timeout` | Clock | "The request took too long to complete. Please try again." | ✅ |
| `validation` | AlertTriangle | "Please check your input and try again." | ❌ |
| `not-found` | AlertTriangle | "The requested resource was not found." | ❌ |
| `generic` | AlertTriangle | "An unexpected error occurred. Please try again." | ✅ |

## Auto Error Detection

The `SmartApiError` component automatically detects error types based on:

- **Error messages**: Keywords like "network", "timeout", "server"
- **HTTP status codes**: 401/403 → unauthorized, 404 → not-found, 5xx → server
- **Error names**: `NetworkError`, `TimeoutError`

## Styling

All components support:
- **Size variants**: `sm`, `md`, `lg`
- **Custom CSS classes**
- **Dark mode support**
- **Responsive design**

## File Structure
```
src/
├── components/
│   └── common/
│       └── error/
│           ├── index.ts              # Exports
│           ├── ApiErrorBoundary.tsx  # Base component
│           ├── TypedApiError.tsx     # Typed errors
│           └── SmartApiError.tsx     # Smart detection
└── hooks/
    └── useErrorType.ts               # Error type detection
```

## Integration with Toast System

The error components work alongside the toast notification system:

```tsx
// Show both toast and error component
useEffect(() => {
  if (error) {
    showCampaignErrorToast('loadCampaigns');
  }
}, [error]);

if (error) {
  return <SmartApiError error={error} onRetry={refetch} />;
}
```
