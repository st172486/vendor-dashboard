import React, { useEffect, useState } from "react";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { getCurrentUser } from "aws-amplify/auth";
import Cookies from "js-cookie";
import config from "@/config";
import "./App.css";
import { handleLogout } from "./auth/logout";
import { FormStateProvider } from "./contexts/FormStateContext";
import {
  useCurrentUser,
  useLoadCurrentUser,
} from "./common/hooks/auth/use-current-user";
import { AppLoadingSkeleton } from "@/components/common/loading";

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const App: React.FC = () => {
  const [isAuthenticated, setAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const isSetSidRoute = window.location.pathname === "/accounts/setsid";

  // Use the hooks at component level
  const { isLoading: isUserLoading } = useCurrentUser();
  const { loadCurrentUser } = useLoadCurrentUser();

  const redirectToLogin = () => {
    const currentUrl = window.location.href;
    const currentPath = window.location.pathname;
    const isAuthRelatedUrl = currentPath.includes("/logout");
    if (!isAuthRelatedUrl) {
      localStorage.setItem("continueTo", currentUrl);
    } else {
      localStorage.setItem("continueTo", window.location.origin);
    }

    const redirectUrl = config.auth.sso.sessionTokenRedirectUrl;
    window.location.href = `${config.auth.sso.loginUrl}/servicelogin?service=gocentriq&redirect=${redirectUrl}`;
  };

  const checkIsSignedInCookie = async () => {
    try {
      const authenticatedUser = await getCurrentUser();
      const isSignedInKey = `aryasso.${config.auth.cognito.clientId}.${authenticatedUser.userId}.IsSignedIn`;
      const isSignedInSso = Cookies.get(isSignedInKey);
      if (isSignedInSso === "false") {
        handleLogout();
      }
    } catch { /* empty */ }
  };

  useEffect(() => {
    (async function checkSession() {
      try {
        const authenticatedUser = await getCurrentUser();

        if (!authenticatedUser) {
          setIsLoading(false);
          redirectToLogin();
          return;
        }

        const isSignedInKey = `aryasso.${config.auth.cognito.clientId}.${authenticatedUser.userId}.IsSignedIn`;
        const isSignedInSso = Cookies.get(isSignedInKey);

        if (isSignedInSso === "false") {
          setIsLoading(false);
          handleLogout();
        } else {
          setAuthenticated(true);
          setIsLoading(false);
          // Use the helper function to load user data
          try {
            await loadCurrentUser();
          } catch (error: unknown) {
            if (
              error instanceof Error &&
              error.name === "NotAuthorizedException"
            ) {
              redirectToLogin();
              return;
            }
          }
        }
      } catch (err: unknown) {
        setIsLoading(false);
        if (err instanceof Error) {
          if (err.name === "UserUnAuthenticatedException") {
            if (!isSetSidRoute) redirectToLogin();
          } else {
            redirectToLogin();
          }
        } else {
          redirectToLogin();
        }
      }
    })();

    window.addEventListener("focus", checkIsSignedInCookie);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        checkIsSignedInCookie();
      }
    });

    return () => {
      window.removeEventListener("focus", checkIsSignedInCookie);
      document.removeEventListener("visibilitychange", checkIsSignedInCookie);
    };
  }, [isSetSidRoute, loadCurrentUser]);

  const shouldRenderRouter = isAuthenticated || isSetSidRoute;

  if (isLoading || (isAuthenticated && isUserLoading)) {
    return <AppLoadingSkeleton />;
  }

  if (!shouldRenderRouter) {
    return null;
  }

  return (
    <FormStateProvider>
      <RouterProvider router={router} />
    </FormStateProvider>
  );
};

export default App;
