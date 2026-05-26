import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { cognitoConfig } from "../auth/config";
import { saveTokens } from "../auth/tokenStorage";

export function CallbackPage() {
  const navigate = useNavigate();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    async function handleCallback() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const returnedState = params.get("state");
      const error = params.get("error");

      if (error) {
        console.error("OAuth error:", error, params.get("error_description"));
        navigate("/", { replace: true });
        return;
      }

      if (!code || !returnedState) {
        navigate("/", { replace: true });
        return;
      }

      const savedState = sessionStorage.getItem("oauth_state");
      if (returnedState !== savedState) {
        console.error("State mismatch: possible CSRF attack");
        navigate("/", { replace: true });
        return;
      }

      const verifier = sessionStorage.getItem("pkce_verifier");
      if (!verifier) {
        console.error("Missing code verifier");
        navigate("/", { replace: true });
        return;
      }

      try {
        const response = await fetch(`${cognitoConfig.domain}/oauth2/token`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "authorization_code",
            client_id: cognitoConfig.clientId,
            redirect_uri: cognitoConfig.redirectUri,
            code,
            code_verifier: verifier,
          }).toString(),
        });

        if (!response.ok) {
          const text = await response.text();
          throw new Error(`Token exchange failed: ${text}`);
        }

        const tokens = await response.json();
        saveTokens(tokens);

        sessionStorage.removeItem("pkce_verifier");
        sessionStorage.removeItem("oauth_state");

        navigate("/", { replace: true });
      } catch (err) {
        console.error("Token exchange error:", err);
        navigate("/", { replace: true });
      }
    }

    handleCallback();
  }, [navigate]);

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
      <p>認証中...</p>
    </div>
  );
}
