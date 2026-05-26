# AWS Cognito Hosted UI 認証 React アプリ

OAuth 2.0 Authorization Code + PKCE フローを使った Cognito Hosted UI 認証の学習用アプリです。
外部ライブラリを使わず、素の Fetch API で実装しています。

## セットアップ

### 1. 依存パッケージのインストール

```bash
npm install
```

### 2. 環境変数の設定

```bash
cp .env.example .env
```

`.env` を編集して Cognito の設定を記入します（後述）。

### 3. 開発サーバー起動

```bash
npm run dev
```

---

## AWS Cognito の設定手順

### Step 1: User Pool を作成する

1. AWS Console → **Amazon Cognito** → **ユーザープールを作成**
2. サインインオプション: **メールアドレス** にチェック
3. パスワードポリシー: デフォルトで OK
4. MFA: 必要に応じて設定（学習目的なら「MFA なし」で OK）
5. メール送信: デフォルト（Cognito が送信）で OK
6. ユーザープール名を入力 → **作成**

### Step 2: アプリクライアントを作成する

作成したユーザープール → **アプリケーションの統合** タブ → **アプリクライアントの追加**

| 設定項目 | 値 |
|---|---|
| アプリクライアント名 | 任意 |
| クライアントシークレット | **生成しない** (PKCE フローでは不要) |
| 認証フロー | `ALLOW_USER_AUTH`, `ALLOW_REFRESH_TOKEN_AUTH` |

### Step 3: Hosted UI ドメインを設定する

**アプリケーションの統合** タブ → **ドメイン** → **Cognito ドメイン** を選択して任意のサブドメインを入力。

例: `https://my-app-auth.auth.ap-northeast-1.amazoncognito.com`

### Step 4: コールバック URL を設定する

**アプリクライアント** → 対象クライアントを選択 → **編集**

| 設定項目 | 値 |
|---|---|
| 許可されているコールバック URL | `http://localhost:5173/callback` |
| 許可されているサインアウト URL | `http://localhost:5173` |
| OAuth 2.0 許可タイプ | `Authorization code grant` にチェック |
| OpenID Connect スコープ | `openid`, `email`, `profile` にチェック |

### Step 5: .env に設定を記入する

```env
VITE_COGNITO_REGION=ap-northeast-1
VITE_COGNITO_USER_POOL_ID=ap-northeast-1_xxxxxxxxx   # ユーザープールID
VITE_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx      # アプリクライアントID
VITE_COGNITO_DOMAIN=https://xxxx.auth.ap-northeast-1.amazoncognito.com  # Hosted UI ドメイン
VITE_REDIRECT_URI=http://localhost:5173/callback
VITE_LOGOUT_URI=http://localhost:5173
```

---

## 動作確認

1. `npm run dev` でサーバーを起動
2. `http://localhost:5173` にアクセス → Cognito Hosted UI にリダイレクトされる
3. **「アカウントを作成」** から新規登録 → メールで確認コードを入力
4. ログイン → アプリにリダイレクトされ、ユーザー情報が表示される
5. **ログアウト** ボタンでセッションが削除され、Hosted UI に戻る

---

## アーキテクチャ

```
ブラウザ → / → ProtectedRoute → 未認証 → login()
                                         ↓
                              Cognito Hosted UI（ログイン）
                                         ↓
                              /callback?code=xxx&state=xxx
                                         ↓
                              CallbackPage（state 検証 + code → token 交換）
                                         ↓
                              sessionStorage にトークン保存
                                         ↓
                              / → HomePage（ユーザー情報表示）
```

### ディレクトリ構成

```
src/
├── auth/
│   ├── config.ts         # 環境変数から Cognito 設定を読み込む
│   ├── pkce.ts           # PKCE code_verifier/challenge 生成・ログイン URL 構築
│   ├── tokenStorage.ts   # sessionStorage へのトークン保存/取得/削除
│   └── useAuth.ts        # 認証状態管理フック
├── pages/
│   ├── HomePage.tsx      # 保護されたトップページ（ユーザー情報・ログアウト）
│   └── CallbackPage.tsx  # OAuth コールバック処理
└── components/
    └── ProtectedRoute.tsx # 未認証時にログインへリダイレクト
```

---

## 認証シーケンス図

```mermaid
sequenceDiagram
    actor User as ユーザー
    participant App as アプリ<br/>(localhost:5173)
    participant Storage as sessionStorage
    participant HostedUI as Cognito Hosted UI<br/>(ログイン画面)
    participant Token as Cognito<br/>トークンエンドポイント

    User->>App: / にアクセス
    App->>Storage: トークン確認
    Storage-->>App: なし

    Note over App: PKCEの準備
    App->>App: verifier 生成（合言葉）
    App->>App: challenge 生成（ハッシュ済み合言葉）
    App->>App: state 生成（確認票）
    App->>Storage: verifier と state を保存

    App->>HostedUI: リダイレクト<br/>（code_challenge, state を送付）
    HostedUI->>Storage: challengeを記憶
    User->>HostedUI: メール+PWでログイン
    HostedUI-->>App: /callback?code=xxx&state=ABC<br/>（引換券を返す）

    Note over App: コールバック処理
    App->>Storage: state を取得して照合（CSRF確認）
    App->>Storage: verifier を取得（生の合言葉）
    App->>Token: POST /oauth2/token<br/>（引換券 + 生の合言葉）
    Token->>Token: verifierをハッシュ→challengeと照合
    Token-->>App: IDトークン / アクセストークン

    App->>Storage: トークンを保存
    App->>App: / へリダイレクト
    App->>Storage: トークン確認
    Storage-->>App: あり・期限内
    App->>User: ホームページ表示<br/>（メール・sub等）
```

---

## セキュリティメモ

- **PKCE**: `code_verifier` を `sessionStorage` に保存し、コールバック後に削除します。
- **State**: CSRF 対策として `state` パラメーターを生成・検証します。
- **トークン**: `sessionStorage` に保存するためタブを閉じると削除されます（`localStorage` より安全）。
- **クライアントシークレット不要**: PKCE フローのため App Client にシークレットは不要です。
