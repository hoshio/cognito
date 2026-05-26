import { useAuth } from "../auth/useAuth";
import { getTokens } from "../auth/tokenStorage";

export function HomePage() {
  const { user, logout } = useAuth();
  const tokens = getTokens();

  const expiresAt = tokens
    ? new Date((tokens.issued_at + tokens.expires_in) * 1000).toLocaleString("ja-JP")
    : "-";

  return (
    <div style={{ maxWidth: 640, margin: "60px auto", padding: "0 16px", fontFamily: "sans-serif" }}>
      <h1>ホームページ</h1>
      <p>ログインに成功しました。</p>

      <section style={{ background: "#f5f5f5", borderRadius: 8, padding: 24, marginTop: 24 }}>
        <h2 style={{ marginTop: 0 }}>ユーザー情報</h2>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <tbody>
            <InfoRow label="メール" value={user?.email ?? "-"} />
            <InfoRow label="Sub (ID)" value={user?.sub ?? "-"} />
            <InfoRow
              label="メール確認済み"
              value={user?.email_verified ? "はい" : "いいえ"}
            />
            <InfoRow label="トークン有効期限" value={expiresAt} />
          </tbody>
        </table>
      </section>

      <button
        onClick={logout}
        style={{
          marginTop: 32,
          padding: "10px 24px",
          background: "#e53e3e",
          color: "#fff",
          border: "none",
          borderRadius: 6,
          fontSize: 16,
          cursor: "pointer",
        }}
      >
        ログアウト
      </button>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <tr>
      <td
        style={{
          padding: "8px 12px 8px 0",
          fontWeight: "bold",
          color: "#555",
          width: 160,
          verticalAlign: "top",
        }}
      >
        {label}
      </td>
      <td style={{ padding: "8px 0", wordBreak: "break-all" }}>{value}</td>
    </tr>
  );
}
