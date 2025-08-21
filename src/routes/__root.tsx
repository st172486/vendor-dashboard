import { createRootRoute, Outlet, ErrorComponent } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import { Navbar } from '@/components/navbar';
import { Toaster } from '@/components/ui/sonner';
import { Button } from '@/components/ui/button';

// we can add our navbar and footer here

export const Route = createRootRoute({
  component: () => (
    <>
      <Navbar />
      <div className="pt-16 transition-all duration-900 ease-in-out"> {/* Added smooth transition for page changes */}
        <Outlet />
      </div>
      <Toaster />
      {process.env.NODE_ENV === 'development' && <TanStackRouterDevtools />}
    </>
  ),
  errorComponent: ({ error, reset }) => {
    // Handle dynamic import errors specifically
    if (error?.message?.includes('Failed to fetch dynamically imported module')) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Loading Error
            </h1>
            <p className="text-gray-600 mb-6">
              Failed to load the page. This might be due to a network issue or cached files.
            </p>
            <div className="space-y-3">
              <Button
                onClick={() => location.reload()}
                className="w-full"
              >
                Refresh Page
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  // Clear cache and reload
                  if (typeof window !== 'undefined' && 'caches' in window) {
                    caches.keys().then(names => {
                      names.forEach(name => caches.delete(name));
                    }).then(() => {
                      location.reload();
                    });
                  } else {
                    location.reload();
                  }
                }}
                className="w-full"
              >
                Clear Cache & Reload
              </Button>
              <Button
                variant="ghost"
                onClick={() => reset()}
                className="w-full"
              >
                Try Again
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // Default error handling
    return <ErrorComponent error={error} />;
  },
})