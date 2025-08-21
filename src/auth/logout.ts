import { signOut } from "aws-amplify/auth";
import { revokeCognitoRefreshToken } from "./revoke-token";
import config from "@/config";
import { clearCurrentUser } from "@/common/hooks/auth";
import type { QueryClient } from "@tanstack/react-query";

export async function handleLogout(queryClient?: QueryClient): Promise<void> {
  try {
    // Clear React Query cache for current user if queryClient is provided
    if (queryClient) {
      clearCurrentUser(queryClient);
    }

    // Sign out from Cognito
    await signOut();

    // Revoke refresh token
    await revokeCognitoRefreshToken();

    // Clean up session and impersonation data
    sessionStorage.removeItem("aryaidp");
    localStorage.removeItem("Impersonate");
    localStorage.removeItem("ImpersonatedUser");
    localStorage.removeItem("ManagementUser");
    localStorage.removeItem("ManagementUserId");

    // Set ContinueTo path (optional)
    localStorage.setItem("ContinueTo", "/");

    // Redirect to Cognito logout endpoint
    const logoutUrl = `${config.auth.sso.loginUrl}/logout?service=gocentriq&redirect=${config.auth.sso.logoutRedirectUrl}`;

    window.location.href = logoutUrl;
  } catch (err) {
    console.error("Logout failed", err);
  }
}
