import { createLazyFileRoute, useSearch,useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useClients } from '../features/client-management/hooks/useClients'
import { PageSkeleton } from '../components/ui/loading-skeletons'
import { ClientDataSourceDashboard } from '../features/client-management/components/ClientDataSourceDashboard'
import { useFormState } from '@/contexts/FormStateContext'

// Define search params type for dashboard
interface DashboardSearch {
  showModal?: string
  clientData?: string
}

export const Route = createLazyFileRoute('/dashboard')({
  component: Dashboard,
})

function Dashboard() {
  const search = useSearch({ from: '/dashboard' }) as DashboardSearch
  const { setClientData } = useFormState()
  
  
  const navigate = useNavigate()
  
  // Fetch clients data
  const { data: clientsData, isLoading, error } = useClients()

  // Check for existing clients and redirect when loading is complete
  useEffect(() => {
    if (!isLoading && clientsData) {
      const clients = clientsData.clients || []
      if (clients.length > 0) {
        // Clients exist, redirect to campaign page
        navigate({ to: '/campaign' })
      }
    }
  }, [isLoading, clientsData, navigate])

  // Show full-page loading skeleton while fetching clients OR if we have clients (to prevent flash)
  if (isLoading || (clientsData?.clients && clientsData.clients.length > 0)) {
    return <PageSkeleton />
  }

  // Handle error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error loading dashboard. Please try again.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  // If we reach here, loading is complete and no clients exist, show client creation UI
  return <ClientDataSourceDashboard searchParams={search} onClientDataUpdate={setClientData} />
}