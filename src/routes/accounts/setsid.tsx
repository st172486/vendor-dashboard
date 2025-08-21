import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useSearch, useNavigate } from "@tanstack/react-router";
import { getAccountTokens } from "@/auth/get-account-tokens";
import ApplicationLoadingScreen from "@/components/application-loading-screen";

export const Route = createFileRoute("/accounts/setsid")({
  component: RouteComponent,
  validateSearch: (search: Record<string, unknown>) => {
    if (typeof search.sidt !== "string") {
      throw new Error("Missing or invalid sidt");
    }
    return { sidt: search?.sidt };
  },
});

function setTokens(tokens: Record<string, string>) {
  Object.entries(tokens).forEach(([key, value]) => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.error(`Error storing token: ${key}`, e);
    }
  });
}

function RouteComponent() {
  const searchParams = useSearch({ from: "/accounts/setsid" });
  const navigate = useNavigate();

  useEffect(() => {
    const run = async () => {
      const sidt = searchParams.sidt;
      if (!sidt) return;

      const tokens = await getAccountTokens(sidt);
      setTokens(tokens);

      const continueTo = localStorage.getItem("continueTo");
      if (continueTo) {
        localStorage.removeItem("continueTo");
        window.location.replace(continueTo);
      } else {
        navigate({ to: "/" });
      }
    };
    run();
  }, [searchParams.sidt, navigate]);

  return <ApplicationLoadingScreen />;
}
