import * as React from "react"
import { useFormState } from '@/contexts/FormStateContext';
import { useNavigate } from '@tanstack/react-router'
import { CentriqLogo } from '@/components/ui/centriq-logo'
import { UserProfileDropdown } from '@/features/user-management'
import { useCurrentUser } from '@/common/hooks/auth/use-current-user'

export const Navbar = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ ...props }, ref) => {
    const [isDropdownOpen, setIsDropdownOpen] = React.useState(false)
    const navigate = useNavigate()
    const { currentUser } = useCurrentUser()
    const { setCampaignData ,clearClientData} = useFormState();

    // Derive userName and userEmail from currentUser data
    const userName = currentUser?.name ||
      (currentUser?.given_name && currentUser?.family_name
        ? `${currentUser.given_name} ${currentUser.family_name}`
        : currentUser?.given_name || 'User')

    const userEmail = currentUser?.email || 'user@example.com'

    const getInitials = (name: string) => {
      return name
        .split(' ')
        .map(word => word.charAt(0).toUpperCase())
        .join('')
        .slice(0, 2); // Take only first 2 initials
    };

    // Smart navigation function that checks for clients
    const handleDashboardNavigation = () => {
      const clients = []
      setCampaignData({});
      clearClientData();
      
      if (clients.length > 0) {
        navigate({ to: '/campaign' });
      } else {
        navigate({ to: '/dashboard' });
      }
    };

    const handleUserAccountClick = () => {
      setIsDropdownOpen(false)
    }

    const handleHelpSupportClick = () => {
      setIsDropdownOpen(false)
    }

    const handleAccountManagementClick = () => {
      navigate({ to: '/account' })
      setIsDropdownOpen(false)
    }

    const handleLogoutClick = () => {
      navigate({ to: '/logout' });
    }

    return (
      <div ref={ref} className="fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200 px-8 py-4" {...props}>
        <div className="flex items-center justify-between px-16 mx-auto" style={{ maxWidth: 'calc(100% - 40px)' }}>
          <div className="flex items-center gap-8 ml-2">
            <div className="flex items-center gap-2">
              <div
                className="cursor-pointer hover:opacity-80 transition-opacity"
                onClick={handleDashboardNavigation}
              >
                <CentriqLogo className="h-6" />
              </div>
            </div>
            <nav className="flex items-center gap-8">
              <button
                onClick={handleDashboardNavigation}
                className="text-blue-600 font-semibold text-sm leading-5 tracking-normal hover:opacity-80 transition-opacity cursor-pointer"
              >
                Dashboard
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-6 mr-8">
            {/* User Avatar with Dropdown */}
            <div className="relative">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity"
                style={{ backgroundColor: '#3B82F8', border: '1px solid #063E98' }}
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              >
                <span className="text-white text-xs font-semibold">{getInitials(userName)}</span>
              </div>

              <UserProfileDropdown
                userName={userName}
                userEmail={userEmail}
                isOpen={isDropdownOpen}
                onClose={() => setIsDropdownOpen(false)}
                onUserAccountClick={handleUserAccountClick}
                onHelpSupportClick={handleHelpSupportClick}
                onAccountManagementClick={handleAccountManagementClick}
                onLogoutClick={handleLogoutClick}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }
)

Navbar.displayName = "Navbar"