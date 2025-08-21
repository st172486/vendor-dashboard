# Client Management Routes

This project now includes dedicated routes for client management:

## Routes Created

### 1. `/client` - Client List Route
- **File**: `src/routes/client.lazy.tsx`
- **Component**: Renders `ClientManagementOverview` component
- **Purpose**: Displays a table of all clients with search, filter, and action capabilities

### 2. `/client/$id` - Client Details Route
- **File**: `src/routes/client.$id.lazy.tsx`
- **Component**: Renders `ClientDetails` component with the specific client ID
- **Purpose**: Displays detailed information about a specific client

## Components

### ClientDetails Component
- **File**: `src/features/client-management/components/ClientDetails.tsx`
- **Features**:
  - Displays comprehensive client information
  - Shows basic information, feed configuration, and mapping tags
  - Includes status and timestamp information
  - Provides navigation back to client list
  - Includes action buttons for editing and exporting

## Navigation

### From Client List to Details
- Click on any client row in the table OR
- Click the "View" action in the client actions dropdown

### From Details Back to List
- Click the "Back to Client Management" button

## Usage Example

```typescript
// Navigate to client list
navigate({ to: '/client' })

// Navigate to specific client details
navigate({ to: '/client/$id', params: { id: 'client-123' } })
```

## API Integration

The ClientDetails component uses the existing `useClients` hook to fetch client data and finds the specific client by ID from the list.

## Features

- **Responsive Design**: Works on desktop and mobile
- **Loading States**: Shows loading spinner while fetching data
- **Error Handling**: Displays error messages if data fails to load
- **Client Not Found**: Shows appropriate message if client ID doesn't exist
- **Avatar Generation**: Generates colored avatars with initials for each client
- **Timestamp Formatting**: Displays dates in a readable format
- **Status Badges**: Visual indicators for active/inactive status
