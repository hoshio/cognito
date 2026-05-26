import { useState, useEffect, useCallback } from "react";
import { cognitoConfig } from "./config";
import {
  generateCodeVerifier,
  generateCodeChallenge,
  buildLoginUrl,
} from "./pkce";
import {
  getTokens,
  clearTokens,
  getIdTokenPayload,
  isTokenExpired,
  type IdTokenPayload,
} from "./tokenStorage";

interface AuthState {
  isAuthenticated: boolean;
  user: IdTokenPayload | null;
  isLoading: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    isLoading: true,
  });

  useEffect(() => {
    const tokens = getTokens();
    if (tokens && !isTokenExpired()) {
      const payload = getIdTokenPayload();
      setState({ isAuthenticated: true, user: payload, isLoading: false });
    } else {
      if (tokens) clearTokens();
      setState({ isAuthenticated: false, user: null, isLoading: false });
    }
  }, []);

  const login = useCallback(async () => {
    const verifier = generateCodeVerifier();
    const challenge = await generateCodeChallenge(verifier);
    const state = generateCodeVerifier(); // reuse random generator for state

    sessionStorage.setItem("pkce_verifier", verifier);
    sessionStorage.setItem("oauth_state", state);

    window.location.href = buildLoginUrl(cognitoConfig, challenge, state);
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    sessionStorage.removeItem("pkce_verifier");
    sessionStorage.removeItem("oauth_state");

    const params = new URLSearchParams({
      client_id: cognitoConfig.clientId,
      logout_uri: cognitoConfig.logoutUri,
    });
    window.location.href = `${cognitoConfig.domain}/logout?${params.toString()}`;
  }, []);

  const refreshAuthState = useCallback(() => {
    const tokens = getTokens();
    if (tokens && !isTokenExpired()) {
      const payload = getIdTokenPayload();
      setState({ isAuthenticated: true, user: payload, isLoading: false });
    } else {
      setState({ isAuthenticated: false, user: null, isLoading: false });
    }
  }, []);

  return {
    isAuthenticated: state.isAuthenticated,
    user: state.user,
    isLoading: state.isLoading,
    login,
    logout,
    refreshAuthState,
  };
}
