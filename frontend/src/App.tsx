import { GoogleOAuthProvider } from "@react-oauth/google";
import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { DashboardApp } from "./components/DashboardApp";
import { GoogleAuthModal } from "./components/GoogleAuthModal";
import { LandingPage } from "./components/LandingPage";
import type { AuthConfig, PublicImpactResponse, User } from "./types";

export function App() {
  const [view, setView] = useState<"landing" | "dashboard">("landing");
  const [authConfig, setAuthConfig] = useState<AuthConfig | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [impact, setImpact] = useState<PublicImpactResponse | null>(null);
  const [impactLoading, setImpactLoading] = useState(true);

  const fetchImpact = useCallback(async () => {
    setImpactLoading(true);
    try {
      const data = await api.getPublicImpact();
      setImpact(data);
    } catch {
      // backend might be starting
    } finally {
      setImpactLoading(false);
    }
  }, []);

  useEffect(() => {
    api.getAuthConfig().then(setAuthConfig).catch(() => null);
    api.getMe().then(setUser).catch(() => setUser(null));
    fetchImpact();
  }, [fetchImpact]);

  const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string) || "";
  const validEnvClientId =
    envClientId && !envClientId.startsWith("your-google-oauth-client-id")
      ? envClientId
      : "";

  const effectiveClientId =
    authConfig?.google_client_id || validEnvClientId || "unconfigured-client-id";

  const handleAuthSuccess = (signedInUser: User) => {
    setUser(signedInUser);
    setAuthModalOpen(false);
    setView("dashboard");
  };

  return (
    <GoogleOAuthProvider key={effectiveClientId} clientId={effectiveClientId}>
      {view === "landing" ? (
        <LandingPage
          impact={impact}
          impactLoading={impactLoading}
          user={user}
          onOpenDashboard={() => setView("dashboard")}
          onOpenAuth={() => setAuthModalOpen(true)}
        />
      ) : (
        <DashboardApp
          user={user}
          authConfig={authConfig}
          onUserChange={setUser}
          onBackHome={() => {
            setView("landing");
            fetchImpact();
          }}
          onDataMutated={fetchImpact}
        />
      )}

      <GoogleAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        authConfig={authConfig}
        onSuccess={handleAuthSuccess}
      />
    </GoogleOAuthProvider>
  );
}

export default App;
