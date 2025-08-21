import { createLazyFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { handleLogout } from '@/auth/logout'

export const Route = createLazyFileRoute('/logout')({
  component: LogoutComponent,
})

function LogoutComponent() {
  useEffect(() => {
    // Immediately trigger logout when this route is accessed
    handleLogout()
  }, [])

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
        <p className="text-gray-600">Logging out...</p>
      </div>
    </div>
  )
}
