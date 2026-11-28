import { GoogleLogin } from "@react-oauth/google";
import { AlertCircle, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import type { AuthConfig, User } from "../types";

interface Props {
  open: boolean;
  onClose: () => void;
  authConfig: AuthConfig | null;
  onSuccess: (user: User) => void;
  inline?: boolean;
}

export function GoogleAuthCard({
  authConfig,
  onSuccess,
  onClose,
  inline = false,
}: Omit<Props, "open">) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const clientIdConfigured = Boolean(
    authConfig?.google_client_id_configured ||
      (import.meta.env.VITE_GOOGLE_CLIENT_ID &&
        !String(import.meta.env.VITE_GOOGLE_CLIENT_ID).startsWith(
          "your-google-oauth-client-id"
        ))
  );

  const handleCredential = async (credential?: string) => {
    if (!credential) {
      setError("Google did not return an ID token. Please try again.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await api.googleLogin(credential);
      onSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`relative w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl border border-slate-200 ${
        inline ? "mx-auto" : ""
      }`}
    >
      {!inline && (
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close sign in dialog"
        >
          <X className="h-5 w-5" />
        </button>
      )}

      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h3 className="font-serif text-xl font-semibold text-slate-900">
            Sign in to MediCycle
          </h3>
          <p className="text-xs text-slate-500">
            Verified Google OAuth 2.0 • HttpOnly Session Auth
          </p>
        </div>
      </div>

      <p className="mb-5 text-sm leading-relaxed text-slate-600">
        Access live FEFO dispensing, batch expiry risk predictions, inter-clinic
        redistribution execution, and the AI Inventory Copilot.
      </p>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {clientIdConfigured ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-5">
          {loading ? (
            <p className="text-sm font-medium text-blue-600">
              Verifying Google ID token with backend...
            </p>
          ) : (
            <GoogleLogin
              onSuccess={(resp) => handleCredential(resp.credential)}
              onError={() =>
                setError("Google Sign-In popup was closed or failed to authorize.")
              }
              shape="pill"
              size="large"
              theme="outline"
              text="continue_with"
            />
          )}
          <span className="text-[11px] text-slate-500">
            First registered Google user is assigned <strong>Admin</strong> role.
          </span>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
          <p className="font-semibold">Google OAuth Client ID Not Configured Yet</p>
          <p className="leading-relaxed text-amber-800">
            To enable real Google Sign-In, create an OAuth 2.0 Web Client ID in Google
            Cloud Console, add{" "}
            <code className="rounded bg-amber-100 px-1">
              {typeof window !== "undefined" ? window.location.origin : "http://localhost:5173"}
            </code>{" "}
            under <strong>Authorized JavaScript origins</strong>, and set:
          </p>
          <ul className="list-disc pl-4 space-y-1 text-amber-800">
            <li>
              <code>GOOGLE_CLIENT_ID=...</code> in <code>backend/.env</code> (or your
              deployment environment variables)
            </li>
            <li>
              Optional for separate frontend hosting: <code>VITE_GOOGLE_CLIENT_ID=...</code>{" "}
              in <code>frontend/.env</code>
            </li>
          </ul>
          <p className="text-amber-700">
            Restart the backend server after updating <code>GOOGLE_CLIENT_ID</code>.
          </p>
        </div>
      )}
    </div>
  );
}

export function GoogleAuthModal(props: Props) {
  if (!props.open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <GoogleAuthCard
        authConfig={props.authConfig}
        onSuccess={props.onSuccess}
        onClose={props.onClose}
      />
    </div>
  );
}
