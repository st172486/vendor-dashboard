import { createLazyFileRoute } from '@tanstack/react-router'
import { ClientManagementOverview } from '@/features/client-management/components/ClientManagementOverview'

export const Route = createLazyFileRoute('/client')({
  component: ClientPage,
})

function ClientPage() {
  return <ClientManagementOverview />
}
