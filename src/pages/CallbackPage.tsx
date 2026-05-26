import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cognitoConfig } from "../auth/config";
import { saveTokens } from "../auth/tokenStorage";

export function CallbackPage() {
  const navigate = useNavigate();
  const handled = useRef(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    async function handleCallback() {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const returnedState = params.get("state");
      const error = params.get("error");
      const errorDescription = params.get("error_description");

      if (error) {
        setErrorMessage(`Cognito エラー: ${error}${errorDescription ? ` — ${errorDescription}` : ""}`);
        return;
      }

      if (!code || !returnedState) {
        setErrorMessage("認証コードが取得できませんでした。");
        return;
      }

      const savedState = sessionStorage.getItem("oauth_state");
      if (returnedState !== savedState) {
        setErrorMessage("State の不一致が検出されました（CSRF の可能性）。");
        return;
      }

      const verifier = sessionStorage.getItem("pkce_verifier");
      if (!verifier) {
        setErrorMessage("code_verifier が見つかりません。再度ログインしてください。");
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
          throw new Error(`トークン取得失敗 (${response.status}): ${text}`);
        }

        const tokens = await response.json();
        saveTokens(tokens);

        sessionStorage.removeItem("pkce_verifier");
        sessionStorage.removeItem("oauth_state");

        navigate("/", { replace: true });
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : "不明なエラーが発生しました。");
      }
    }

    handleCallback();
  }, [navigate]);

  if (errorMessage) {
    return (
      <div style={{ maxWidth: 560, margin: "80px auto", padding: "0 16px", fontFamily: "sans-serif" }}>
        <h2 style={{ color: "#c53030" }}>認証エラー</h2>
        <p style={{ background: "#fff5f5", border: "1px solid #fc8181", borderRadius: 6, padding: 16, wordBreak: "break-all" }}>
          {errorMessage}
        </p>
        <h3>確認事項</h3>
        <ol>
          <li><code>.env</code> ファイルが存在し、正しい値が設定されているか</li>
          <li>Cognito コンソールのコールバック URL が <code>http://localhost:5173/callback</code> と完全一致しているか</li>
          <li>App Client に「クライアントシークレット」が設定されていないか</li>
        </ol>
        <button
          onClick={() => {
            sessionStorage.removeItem("pkce_verifier");
            sessionStorage.removeItem("oauth_state");
            navigate("/", { replace: true });
          }}
          style={{ padding: "10px 24px", background: "#3182ce", color: "#fff", border: "none", borderRadius: 6, fontSize: 16, cursor: "pointer" }}
        >
          トップに戻る
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
      <p>認証中...</p>
    </div>
  );
}
