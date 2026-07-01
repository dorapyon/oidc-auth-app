"use client";

import { useState } from "react";

type Tab = "auth_code" | "implicit_pkce" | "client_credentials" | "id_token" | "sso";

export function FlowDiagram() {
  const [activeTab, setActiveTab] = useState<Tab>("auth_code");

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-6">
      {/* タブ切り替え */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <TabButton
          active={activeTab === "auth_code"}
          onClick={() => setActiveTab("auth_code")}
          label="🔄 認可コードフロー"
          sublabel="（このアプリ）"
        />
        <TabButton
          active={activeTab === "implicit_pkce"}
          onClick={() => setActiveTab("implicit_pkce")}
          label="⚡ インプリシット / PKCE"
          sublabel="（SPA・モバイル）"
        />
        <TabButton
          active={activeTab === "client_credentials"}
          onClick={() => setActiveTab("client_credentials")}
          label="🤖 クライアントクレデンシャル"
          sublabel="（サーバー間通信）"
        />
        <TabButton
          active={activeTab === "id_token"}
          onClick={() => setActiveTab("id_token")}
          label="🪪 IDトークン"
          sublabel="（OIDCとは）"
        />
        <TabButton
          active={activeTab === "sso"}
          onClick={() => setActiveTab("sso")}
          label="🔗 SSO"
          sublabel="（シングルサインオン）"
        />
      </div>

      {activeTab === "auth_code" && <AuthCodeFlowDiagram />}
      {activeTab === "implicit_pkce" && <ImplicitAndPKCEDiagram />}
      {activeTab === "client_credentials" && <ClientCredentialsDiagram />}
      {activeTab === "id_token" && <IDTokenExplanation />}
      {activeTab === "sso" && <SSODiagram />}
    </div>
  );
}

function TabButton({ active, onClick, label, sublabel }: {
  active: boolean;
  onClick: () => void;
  label: string;
  sublabel: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
        active
          ? "bg-blue-600 text-white shadow"
          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
      }`}
    >
      {label} <span className={`text-xs ${active ? "text-blue-200" : "text-gray-500"}`}>{sublabel}</span>
    </button>
  );
}

function AuthCodeFlowDiagram() {
  return (
    <>
      <h2 className="text-lg font-bold mb-4">🔄 OAuth 2.0 / OIDC 認可コードフロー全体像</h2>
      <div className="overflow-x-auto">
        <div className="min-w-[700px] font-mono text-xs leading-relaxed bg-gray-50 p-4 rounded">
          <pre className="text-gray-700">{`
┌──────────┐       ┌──────────────────┐       ┌─────────────┐
│ ユーザー   │       │  アプリ（この画面）  │       │  Google認可   │
│(ブラウザ)  │       │ （バックエンド）    │       │  サーバー     │
└─────┬────┘       └────────┬─────────┘       └──────┬──────┘
      │                      │                         │
━━━━━━━━━━━━━━━━━━━━━━━ 認証フェーズ ━━━━━━━━━━━━━━━━━━━━━━━
      │                      │                         │
      │ 1. ログインボタンクリック│                         │
      │─────────────────────▶│                         │
      │                      │                         │
      │ 1'. サーバーが302を返す │                         │
      │    「Googleに行って」   │                         │
      │◀─────────────────────│                         │
      │                      │                         │
      │ 2. ブラウザが自動で     │                         │
      │    Googleに移動       │                         │
      │    (client_id, scope, │                         │
      │     redirect_uri,     │                         │
      │     state,            │                         │
      │     code_challenge)   │                         │
      │────────────────────────────────────────────────▶│
      │                      │                         │
      │ 3. 同意画面表示（ブラウザにGoogle画面が表示される） │
      │◀───────────────────────────────────────────────│
      │                      │                         │
      │ 4. ユーザーが「許可」を押す                       │
      │   ※Googleが同意記録を保存（永続）                 │
      │────────────────────────────────────────────────▶│
      │                      │                         │
      │ 5. Googleが302を返す   │                         │
      │    「アプリに戻って」   │                         │
      │    /callback?code=xxx │                         │
      │◀───────────────────────────────────────────────│
      │                      │                         │
      │ 5'. ブラウザが自動で   │                         │
      │    /callback に移動   │                         │
      │    ★認可コードがURLに  │                         │
      │    見える！           │                         │
      │─────────────────────▶│                         │
      │                      │                         │
      │                      │ 6. トークン交換           │
      │   ブラウザを介さない！  │ (code, client_secret,   │
      │   サーバー間直接通信    │  code_verifier)         │
      │                      │────────────────────────▶│
      │                      │                         │
      │                      │ 7. トークン返却           │
      │                      │ (access_token [1時間],    │
      │                      │  refresh_token [長期],    │
      │                      │  id_token [数分])        │
      │                      │◀────────────────────────│
      │                      │                         │
      │                      │ 7'. IDトークン署名検証     │
      │                      │  → Googleの公開鍵で検証   │
      │                      │  → ユーザー情報を取り出す  │
      │                      │  → IDトークンは破棄       │
      │                      │                         │
      │                      │ 7''. セッション作成        │
      │                      │  sessions["abc123"] = {   │
      │                      │    user, access_token,   │
      │                      │    refresh_token         │
      │                      │  }                       │
      │                      │                         │
      │ 8. メイン画面に戻る    │                         │
      │    Set-Cookie:        │                         │
      │    session_id=abc123  │                         │
      │◀─────────────────────│                         │
      │                      │                         │
━━━━━━━━━━━━━━━━━━━━━━ 通常利用フェーズ ━━━━━━━━━━━━━━━━━━━━━
      │                      │                         │
      │ Cookie:session_id     │        ┌─────────────┐  │
      │─────────────────────▶│        │ Google Drive │  │
      │                      │        └──────┬──────┘  │
      │ (セッションで識別)     │               │         │
      │                      │ 9. API呼び出し  │         │
      │                      │ (Bearer        │         │
      │                      │  access_token) │         │
      │                      │──────────────▶│         │
      │                      │               │         │
      │                      │ 10. レスポンス  │         │
      │                      │◀──────────────│         │
      │                      │               │         │
      │ 11. 結果表示          │               │         │
      │◀─────────────────────│               │         │
      │                      │               │         │
━━━━━━━━━━━━━━━━━━ access_token期限切れ（≒1時間後）━━━━━━━━━━━━
      │                      │               │         │
      │ Cookie:session_id     │               │         │
      │─────────────────────▶│               │         │
      │                      │ API呼び出し    │         │
      │                      │──────────────▶│         │
      │                      │ 401 期限切れ   │         │
      │                      │◀──────────────│         │
      │                      │                         │
      │                      │ refresh_tokenで          │
      │  ユーザーは           │ 新access_token取得       │
      │  何も気づかない        │────────────────────────▶│
      │                      │                         │
      │                      │ 新access_token           │
      │                      │◀────────────────────────│
      │                      │               │         │
      │                      │ 再度API呼び出し │         │
      │                      │──────────────▶│         │
      │                      │ 成功          │         │
      │                      │◀──────────────│         │
      │ 結果表示              │               │         │
      │◀─────────────────────│               │         │
      │                      │               │         │
━━━━━━━━━━━━ refresh_token無効化 or セッション切れ ━━━━━━━━━━━━
      │                      │                         │
      │ Cookie:session_id     │                         │
      │─────────────────────▶│                         │
      │                      │ → セッション切れ          │
      │                      │   or refresh_token無効   │
      │                      │                         │
      │ 「再ログインして       │                         │
      │  ください」           │                         │
      │◀─────────────────────│                         │
      │                      │                         │
      │  → ステップ1に戻る     │                         │
      │   （同意記録があれば    │                         │
      │    ステップ3-4は       │                         │
      │    スキップされる）    │                         │
`}</pre>
        </div>
      </div>

      <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded text-sm">
        <p className="font-bold text-orange-800 mb-2">🔀 リダイレクトは2回起きる:</p>
        <ul className="space-y-1 text-orange-900">
          <li>• <strong>1回目（ステップ1&apos;→2）:</strong> アプリがブラウザに「Googleに行け」と302を返す → ブラウザがGoogleに移動</li>
          <li>• <strong>2回目（ステップ5→5&apos;）:</strong> Googleがブラウザに「アプリに戻れ」と302を返す → ブラウザがアプリに移動（認可コード付き）</li>
        </ul>
      </div>

      <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded text-sm">
        <p className="font-bold text-yellow-800 mb-2">💡 なぜ認可コード（ステップ5）を挟むのか？</p>
        <ul className="space-y-1 text-yellow-900">
          <li>• ステップ5→5&apos;で<strong>認可コードがブラウザを経由する</strong>（URLに表示される）</li>
          <li>• もしここでアクセストークンを直接返したら、ブラウザ履歴や拡張機能から盗まれる危険</li>
          <li>• 認可コードは<strong>単体では無価値</strong>（client_secretがないとトークンに交換不可＋数分で失効）</li>
          <li>• ステップ6-7は<strong>サーバー間の直接通信</strong>なので、トークンはブラウザに一切見えない</li>
        </ul>
      </div>

      {/* ログイン後のライフサイクル */}
      <div className="mt-6 border-t border-gray-200 pt-6">
        <h3 className="text-lg font-bold mb-4">⏱️ ログイン後のライフサイクル</h3>
        <p className="text-sm text-gray-600 mb-4">
          上記フローでトークンを取得した後、セッション・トークンがどう使われ、いつ切れるか：
        </p>

        <div className="overflow-x-auto mb-4">
          <div className="min-w-[600px] font-mono text-xs leading-relaxed bg-gray-50 p-4 rounded">
            <pre className="text-gray-700">{`
【フロー完了直後】
  ├─ IDトークン → 署名検証 → ユーザー情報取り出し → 破棄（もう不要）
  ├─ セッション作成 → ブラウザにCookie: session_id=abc123 を発行
  ├─ アクセストークン保存（有効: 約1時間）
  └─ リフレッシュトークン保存（有効: 長期間）

  ～ 通常利用（セッション有効中）～
  ブラウザ → Cookie: session_id → サーバー → access_tokenでAPI呼ぶ

  ～ 約1時間経過 ～

【アクセストークン期限切れ】
  API呼び出し → 401 → refresh_tokenで自動更新 → 新access_tokenで再試行
  ★ ユーザーは気づかない

  ～ 数ヶ月経過 or ユーザーが権限取り消し ～

【リフレッシュトークン無効化 or セッション切れ】
  → 復旧不可 → OAuthフローを最初（ステップ1）からやり直し
  → ただしGoogleに同意記録があれば同意画面(ステップ3-4)はスキップ
`}</pre>
          </div>
        </div>

        {/* 寿命まとめ */}
        <div className="overflow-x-auto mb-4">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-200 px-3 py-2 text-left">要素</th>
                <th className="border border-gray-200 px-3 py-2 text-left">寿命</th>
                <th className="border border-gray-200 px-3 py-2 text-left">保存場所</th>
                <th className="border border-gray-200 px-3 py-2 text-left">切れたら？</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-200 px-3 py-2">🪪 IDトークン</td>
                <td className="border border-gray-200 px-3 py-2">数分〜1時間</td>
                <td className="border border-gray-200 px-3 py-2">検証後すぐ破棄</td>
                <td className="border border-gray-200 px-3 py-2">影響なし</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-200 px-3 py-2">🍪 セッション</td>
                <td className="border border-gray-200 px-3 py-2">アプリ次第（24h〜7日）</td>
                <td className="border border-gray-200 px-3 py-2">サーバーDB + Cookie</td>
                <td className="border border-gray-200 px-3 py-2 text-red-600">再ログイン</td>
              </tr>
              <tr>
                <td className="border border-gray-200 px-3 py-2">🔑 アクセストークン</td>
                <td className="border border-gray-200 px-3 py-2">約1時間</td>
                <td className="border border-gray-200 px-3 py-2">サーバーDB</td>
                <td className="border border-gray-200 px-3 py-2 text-orange-600">自動更新</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-200 px-3 py-2">🔄 リフレッシュトークン</td>
                <td className="border border-gray-200 px-3 py-2">長期間</td>
                <td className="border border-gray-200 px-3 py-2">サーバーDB</td>
                <td className="border border-gray-200 px-3 py-2 text-red-600">再ログイン</td>
              </tr>
              <tr>
                <td className="border border-gray-200 px-3 py-2">✅ Googleの同意記録</td>
                <td className="border border-gray-200 px-3 py-2">取り消されるまで永続</td>
                <td className="border border-gray-200 px-3 py-2">Googleのサーバー</td>
                <td className="border border-gray-200 px-3 py-2">同意画面が再表示</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 依存関係 */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded text-sm">
          <p className="font-bold text-blue-800 mb-2">🗺️ 依存関係（上位が切れると下位すべて使えない）:</p>
          <div className="font-mono text-xs bg-white p-3 rounded border border-blue-100">
            <pre className="text-blue-900">{`Googleの同意記録（永続）
 └─ リフレッシュトークン（長期）
      └─ アクセストークン（1時間）を何度でも再取得
           └─ Google Drive API 呼び出し
 └─ セッション（アプリが管理）
      └─ ブラウザからユーザーを識別`}</pre>
          </div>
        </div>

        {/* 増分認可 */}
        <div className="mt-6 border-t border-gray-200 pt-6">
          <h3 className="text-lg font-bold mb-4">➕ 増分認可（スコープの追加）</h3>
          <p className="text-sm text-gray-600 mb-4">
            最初はログインだけ、後からDriveの権限を追加したくなった場合：
          </p>

          <div className="overflow-x-auto mb-4">
            <div className="font-mono text-xs leading-relaxed bg-gray-50 p-4 rounded">
              <pre className="text-gray-700">{`
【初回ログイン時】
  scope = "openid email profile"
  → IDトークン + アクセストークン（ユーザー情報取得用）
  → ログイン完了。Driveへのアクセス権はまだない。

【後日、Driveにアップロードしたくなった】
  scope = "drive.file"
  include_granted_scopes = true    ← 前回の許可を引き継ぐ
  → 認可フローを再度実行
  → Googleは「追加分だけ」の同意画面を出す:
    「このアプリにDriveへの書き込みを許可しますか？」

【結果】
  新しいアクセストークン:
    scope = "openid email profile drive.file"  ← 全部入り
`}</pre>
            </div>
          </div>

          {/* 比較表 */}
          <div className="mb-4 overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-200 px-3 py-2 text-left">方法</th>
                  <th className="border border-gray-200 px-3 py-2 text-left">メリット</th>
                  <th className="border border-gray-200 px-3 py-2 text-left">デメリット</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-200 px-3 py-2 font-medium">最初から全スコープ要求</td>
                  <td className="border border-gray-200 px-3 py-2">認可フローは1回で済む</td>
                  <td className="border border-gray-200 px-3 py-2 text-red-600">同意画面が怖い（いきなり「Driveの操作」が出る）</td>
                </tr>
                <tr className="bg-gray-50">
                  <td className="border border-gray-200 px-3 py-2 font-medium">必要な時に増分認可</td>
                  <td className="border border-gray-200 px-3 py-2">ユーザーが理解しやすい（使う直前に聞く）</td>
                  <td className="border border-gray-200 px-3 py-2">認可フローが複数回走る</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-green-50 border border-green-200 rounded text-sm text-green-800">
            💡 <strong>ベストプラクティス:</strong> 必要になったタイミングで追加スコープを要求する。
            最初から「Drive削除」の権限を求めるアプリは怖いので、使う直前に聞くのがUX的に良い。
          </div>
        </div>
      </div>
    </>
  );
}

function ImplicitAndPKCEDiagram() {
  return (
    <>
      <h2 className="text-lg font-bold mb-4">⚡ インプリシットフロー vs 認可コード + PKCE</h2>
      <p className="text-sm text-gray-600 mb-4">
        バックエンドがないアプリ（SPA、モバイルアプリ）でOAuthをどう使うか。
        インプリシットは旧方式（非推奨）、PKCEが現在の推奨方式。
      </p>

      {/* インプリシットフロー */}
      <div className="mb-6">
        <h3 className="font-bold text-red-700 mb-3">❌ インプリシットフロー（非推奨）</h3>
        <p className="text-sm text-gray-600 mb-3">
          認可コードを挟まず、<strong>アクセストークンを直接ブラウザに返す</strong>フロー。
        </p>

        <div className="overflow-x-auto mb-4">
          <div className="min-w-[600px] font-mono text-xs leading-relaxed bg-red-50 p-4 rounded border border-red-200">
            <pre className="text-red-900">{`
┌──────────┐                          ┌─────────────┐
│ ユーザー   │                          │  Google認可   │
│(ブラウザ)  │  ※バックエンドなし         │  サーバー     │
└─────┬────┘                          └──────┬──────┘
      │                                       │
      │ 1. 認可リクエスト                       │
      │   response_type=token ← ★ここが違う    │
      │──────────────────────────────────────▶│
      │                                       │
      │ 2. 同意画面                             │
      │◀──────────────────────────────────────│
      │                                       │
      │ 3. 許可                                │
      │──────────────────────────────────────▶│
      │                                       │
      │ 4. トークンを直接返す ★危険！            │
      │   302 Location:                        │
      │   /callback#access_token=ya29...       │
      │            ↑ URLに直接トークン！         │
      │◀──────────────────────────────────────│
      │                                       │
      │ ※ トークン交換のステップがない            │
      │ ※ client_secretもcode_verifierもない   │
      │ ※ リフレッシュトークンは返せない          │
`}</pre>
          </div>
        </div>

        <div className="p-3 bg-red-50 border border-red-200 rounded text-sm">
          <p className="font-bold text-red-800 mb-2">🚨 なぜ非推奨になったか:</p>
          <ul className="text-red-700 space-y-1">
            <li>• トークンがURLに丸見え → ブラウザ履歴、拡張機能、ログに残る</li>
            <li>• リフレッシュトークンが返せない → 期限切れのたびに再認可が必要</li>
            <li>• トークン漏洩 = 即悪用される（認可コードなら単体では無価値だった）</li>
          </ul>
        </div>
      </div>

      {/* PKCE */}
      <div className="mb-6">
        <h3 className="font-bold text-green-700 mb-3">✅ 認可コード + PKCE（推奨）</h3>
        <p className="text-sm text-gray-600 mb-3">
          インプリシットの後継。<strong>client_secretなしでも安全に認可コードフローを使える</strong>仕組み。
          SPA、モバイル、デスクトップアプリで使用。
        </p>

        <div className="overflow-x-auto mb-4">
          <div className="min-w-[600px] font-mono text-xs leading-relaxed bg-green-50 p-4 rounded border border-green-200">
            <pre className="text-green-900">{`
┌──────────┐                          ┌─────────────┐
│ SPA/モバイル │                          │  認可サーバー  │
│(ブラウザ)  │  ※バックエンドなし         │             │
└─────┬────┘                          └──────┬──────┘
      │                                       │
      │ 【事前準備】                             │
      │ code_verifier = ランダム文字列を生成      │
      │ code_challenge = SHA256(code_verifier)  │
      │                                       │
      │ 1. 認可リクエスト                        │
      │   response_type=code                   │
      │   code_challenge=E9Melhoa...（ハッシュ値）│
      │   code_challenge_method=S256           │
      │──────────────────────────────────────▶│
      │                                       │
      │ 2. 同意 → 認可コード返却                 │
      │   /callback?code=xxx                   │
      │◀──────────────────────────────────────│
      │                                       │
      │ 3. トークン交換                          │
      │   code=xxx                            │
      │   code_verifier=dBjftJeZ...（元の値）    │
      │   ※ client_secretは不要！               │
      │──────────────────────────────────────▶│
      │                                       │
      │ 認可サーバー側の検証:                     │
      │   SHA256("dBjftJeZ...") == "E9Melhoa..."│
      │   → 一致！認可リクエストした本人だ         │
      │                                       │
      │ 4. トークン返却                          │
      │   access_token + refresh_token          │
      │◀──────────────────────────────────────│
`}</pre>
          </div>
        </div>

        {/* なぜ安全か */}
        <div className="p-4 bg-green-50 border border-green-200 rounded text-sm mb-4">
          <p className="font-bold text-green-800 mb-2">🔒 なぜPKCEで安全になるか:</p>
          <div className="font-mono text-xs bg-white p-3 rounded border border-green-100 mb-3">
            <pre className="text-green-900">{`攻撃者が認可コードを横取りしたとしても:

  攻撃者: 「code=xxx でトークンください」
  認可サーバー: 「code_verifierは？」
  攻撃者: 「...知らない」
  認可サーバー: 「じゃあダメ」

  ・code_verifierはアプリのメモリにしかない
  ・code_challengeから逆算不可能（SHA256は一方向ハッシュ）
  → 認可コードを盗んでもトークン交換できない！`}</pre>
          </div>
        </div>
      </div>

      {/* 3つのフロー比較表 */}
      <div className="mb-6">
        <h3 className="font-bold text-gray-700 mb-3">📊 3つのフロー比較:</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-200 px-3 py-2 text-left"></th>
                <th className="border border-gray-200 px-3 py-2 text-left text-red-700">インプリシット<br />(非推奨)</th>
                <th className="border border-gray-200 px-3 py-2 text-left text-blue-700">認可コード<br />+ secret</th>
                <th className="border border-gray-200 px-3 py-2 text-left text-green-700">認可コード<br />+ PKCE</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-200 px-3 py-2 font-medium">対象アプリ</td>
                <td className="border border-gray-200 px-3 py-2">SPA（旧）</td>
                <td className="border border-gray-200 px-3 py-2">バックエンドあり</td>
                <td className="border border-gray-200 px-3 py-2">SPA、モバイル、デスクトップ</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-200 px-3 py-2 font-medium">トークンの経路</td>
                <td className="border border-gray-200 px-3 py-2 text-red-600">ブラウザに直接（URLに見える）</td>
                <td className="border border-gray-200 px-3 py-2">サーバー間通信</td>
                <td className="border border-gray-200 px-3 py-2">アプリ→認可サーバー直接</td>
              </tr>
              <tr>
                <td className="border border-gray-200 px-3 py-2 font-medium">client_secret</td>
                <td className="border border-gray-200 px-3 py-2">不要</td>
                <td className="border border-gray-200 px-3 py-2">必要</td>
                <td className="border border-gray-200 px-3 py-2">不要</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-200 px-3 py-2 font-medium">PKCE</td>
                <td className="border border-gray-200 px-3 py-2">なし</td>
                <td className="border border-gray-200 px-3 py-2">任意（多重防御）</td>
                <td className="border border-gray-200 px-3 py-2 font-bold text-green-700">必須</td>
              </tr>
              <tr>
                <td className="border border-gray-200 px-3 py-2 font-medium">リフレッシュトークン</td>
                <td className="border border-gray-200 px-3 py-2 text-red-600">返せない</td>
                <td className="border border-gray-200 px-3 py-2">返せる</td>
                <td className="border border-gray-200 px-3 py-2">返せる</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-200 px-3 py-2 font-medium">安全性</td>
                <td className="border border-gray-200 px-3 py-2 text-red-600">❌ 低い</td>
                <td className="border border-gray-200 px-3 py-2 text-green-600">✅ 高い</td>
                <td className="border border-gray-200 px-3 py-2 text-green-600">✅ 高い</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* このアプリでは */}
      <div className="p-4 bg-purple-50 border border-purple-200 rounded text-sm">
        <p className="font-bold text-purple-800 mb-2">🖥️ このアプリでは（認可コード + secret + PKCE）:</p>
        <ul className="space-y-1 text-purple-900">
          <li>• バックエンドがあるので <code className="bg-purple-100 px-1 rounded">client_secret</code> が使える</li>
          <li>• さらに <code className="bg-purple-100 px-1 rounded">code_challenge</code> / <code className="bg-purple-100 px-1 rounded">code_verifier</code> も使っている（PKCE）</li>
          <li>• つまり<strong>多重防御</strong>: secretでもPKCEでもアプリを証明している</li>
          <li>• 現在のベストプラクティスは「バックエンドがあっても両方使う」</li>
        </ul>
      </div>

      {/* PKCEでトークンがブラウザに返る問題 */}
      <div className="mt-6 border-t border-gray-200 pt-6">
        <h3 className="text-lg font-bold mb-4">🔍 よくある疑問</h3>

        {/* Q1: トークンがブラウザに返されるのは問題ないか */}
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
          <p className="font-bold text-yellow-800 mb-2">Q: PKCE方式でアクセストークンがブラウザに返されるのは問題ない？</p>
          <div className="text-sm text-yellow-900 space-y-2">
            <p>トークン交換のレスポンスは<strong>HTTPSのレスポンスボディ</strong>で返るので、URLには見えません。</p>
            <div className="font-mono text-xs bg-white p-3 rounded border border-yellow-100">
              <pre className="text-yellow-900">{`【インプリシット — 危険】
URL: /callback#access_token=ya29...  ← URLに見える！履歴に残る！

【PKCE — 安全】
1. URL: /callback?code=xxx  ← 認可コードだけ（無価値）
2. fetch("/token", { code, code_verifier })
   → レスポンス: { access_token: "ya29..." }
   ↑ JSの変数に入るだけ。URLに出ない。`}</pre>
            </div>
            <p className="mt-2">ただしSPAの場合、トークンがブラウザのJSメモリにあるので：</p>
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-yellow-100">
                    <th className="border border-yellow-200 px-2 py-1 text-left"></th>
                    <th className="border border-yellow-200 px-2 py-1 text-left">バックエンドあり</th>
                    <th className="border border-yellow-200 px-2 py-1 text-left">SPA（PKCE）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-yellow-200 px-2 py-1">トークンの場所</td>
                    <td className="border border-yellow-200 px-2 py-1">サーバーのメモリ/DB</td>
                    <td className="border border-yellow-200 px-2 py-1">ブラウザのJSメモリ</td>
                  </tr>
                  <tr>
                    <td className="border border-yellow-200 px-2 py-1">XSSで盗まれる？</td>
                    <td className="border border-yellow-200 px-2 py-1 text-green-700">❌ サーバーにあるので無理</td>
                    <td className="border border-yellow-200 px-2 py-1 text-orange-700">⚠️ 可能性あり</td>
                  </tr>
                  <tr>
                    <td className="border border-yellow-200 px-2 py-1">安全度</td>
                    <td className="border border-yellow-200 px-2 py-1">◎ 最も安全</td>
                    <td className="border border-yellow-200 px-2 py-1">○ インプリシットよりは安全</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Q2: PKCEはclient_secretの代わりになっているか */}
        <div className="p-4 bg-orange-50 border border-orange-200 rounded">
          <p className="font-bold text-orange-800 mb-2">Q: PKCEはclient_secretの完全な代わりになっている？</p>
          <div className="text-sm text-orange-900 space-y-3">
            <p><strong>なっていません。</strong>守っているものが違います。</p>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-orange-100">
                    <th className="border border-orange-200 px-3 py-2 text-left"></th>
                    <th className="border border-orange-200 px-3 py-2 text-left">client_secret</th>
                    <th className="border border-orange-200 px-3 py-2 text-left">PKCE (code_verifier)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-orange-200 px-3 py-2 font-medium">何を証明？</td>
                    <td className="border border-orange-200 px-3 py-2">アプリの身元<br />(「登録された正規のアプリだ」)</td>
                    <td className="border border-orange-200 px-3 py-2">リクエストの同一性<br />(「認可リクエストを開始した相手だ」)</td>
                  </tr>
                  <tr className="bg-orange-50">
                    <td className="border border-orange-200 px-3 py-2 font-medium">何から守る？</td>
                    <td className="border border-orange-200 px-3 py-2">偽アプリによるなりすまし</td>
                    <td className="border border-orange-200 px-3 py-2">認可コードの横取り</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="font-mono text-xs bg-white p-3 rounded border border-orange-100">
              <pre className="text-orange-900">{`【PKCEが防げないケース】

悪意あるアプリが:
1. 自分でcode_verifierを生成
2. 自分で認可リクエストを開始
3. ユーザーが(騙されて)許可してしまう
4. 自分のcode_verifierでトークン交換 → 成功してしまう

→ PKCEでは防げない（client_secretなら「登録されたアプリじゃない」で弾ける）
→ ただしこれはユーザーが騙されて許可した場合なのでPKCEの責任範囲外`}</pre>
            </div>

            <p className="text-xs text-orange-700 mt-2">
              <strong>結論:</strong> PKCEは「secretが使えない環境でのベストエフォート」。
              secretが使えるなら <strong>secret + PKCE の両方使う</strong>のが最も安全（このアプリの方式）。
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function ClientCredentialsDiagram() {
  return (
    <>
      <h2 className="text-lg font-bold mb-4">🤖 クライアントクレデンシャルフロー</h2>
      <p className="text-sm text-gray-600 mb-4">
        <strong>ユーザーが関与しない</strong>、アプリ同士の通信に使うフロー。
        バッチ処理やマイクロサービス間通信など、人間の操作が不要な場面で使います。
      </p>

      <div className="overflow-x-auto">
        <div className="min-w-[500px] font-mono text-xs leading-relaxed bg-gray-50 p-4 rounded">
          <pre className="text-gray-700">{`
┌──────────────────┐                ┌─────────────┐
│  アプリ（サーバー）  │                │  認可サーバー  │
│                    │                │             │
└────────┬───────────┘                └──────┬──────┘
         │                                    │
         │ 1. トークンリクエスト                 │
         │    POST /token                     │
         │    grant_type=client_credentials    │
         │    client_id=xxx                   │
         │    client_secret=yyy               │
         │    scope=必要な権限                  │
         │───────────────────────────────────▶│
         │                                    │
         │ 2. トークンレスポンス                 │
         │    { access_token: "...",           │
         │      expires_in: 3600 }            │
         │◀───────────────────────────────────│
         │                                    │
         │         ┌──────────────┐           │
         │         │  対象のAPI     │           │
         │         └──────┬───────┘           │
         │                │                   │
         │ 3. API呼び出し  │                   │
         │ (Bearer token) │                   │
         │───────────────▶│                   │
         │                │                   │
         │ 4. レスポンス   │                   │
         │◀───────────────│                   │

  ※ ユーザーは一切登場しない！
  ※ ブラウザもリダイレクトも不要！
`}</pre>
        </div>
      </div>

      {/* 認可コードフローとの比較 */}
      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded text-sm">
        <p className="font-bold text-blue-800 mb-3">📊 認可コードフローとの比較:</p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-blue-200">
                <th className="text-left py-2 pr-4"></th>
                <th className="text-left py-2 pr-4 text-blue-700">認可コードフロー</th>
                <th className="text-left py-2 text-blue-700">クライアントクレデンシャル</th>
              </tr>
            </thead>
            <tbody className="text-blue-900">
              <tr className="border-b border-blue-100">
                <td className="py-2 pr-4 font-medium">誰の権限?</td>
                <td className="py-2 pr-4">ユーザーの権限</td>
                <td className="py-2">アプリ自身の権限</td>
              </tr>
              <tr className="border-b border-blue-100">
                <td className="py-2 pr-4 font-medium">ユーザーの同意</td>
                <td className="py-2 pr-4">必要（同意画面あり）</td>
                <td className="py-2">不要（人間がいない）</td>
              </tr>
              <tr className="border-b border-blue-100">
                <td className="py-2 pr-4 font-medium">ブラウザ</td>
                <td className="py-2 pr-4">必要（リダイレクト）</td>
                <td className="py-2">不要</td>
              </tr>
              <tr className="border-b border-blue-100">
                <td className="py-2 pr-4 font-medium">使う場面</td>
                <td className="py-2 pr-4">ユーザーのDriveにアクセス等</td>
                <td className="py-2">バッチ処理、サーバー間通信</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Googleでの例</td>
                <td className="py-2 pr-4">OAuthクライアント</td>
                <td className="py-2">サービスアカウント</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 具体例 */}
      <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded text-sm">
        <p className="font-bold text-green-800 mb-2">🔧 使用例:</p>
        <ul className="space-y-1 text-green-900">
          <li>• <strong>夜中のバッチ処理</strong>: 自社DBのデータを別APIに送信。ユーザーはいない。</li>
          <li>• <strong>マイクロサービス間通信</strong>: 注文サービスが在庫サービスのAPIを呼ぶ。</li>
          <li>• <strong>CI/CD</strong>: デプロイツールがクラウドリソースを操作する。</li>
          <li>• <strong>Google Cloud</strong>: サービスアカウントのJSONキーでAPIを呼ぶ。</li>
        </ul>
      </div>

      {/* AIエージェントでのOAuth課題 */}
      <div className="mt-6 border-t border-gray-200 pt-6">
        <h3 className="text-lg font-bold mb-4">🤖 AIエージェントでのOAuth — 課題と解決策</h3>
        
        {/* 単純なケース */}
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded">
          <p className="font-bold text-green-800 mb-2">✅ 単純なケース: ユーザーのトークンをそのまま使う</p>
          <p className="text-sm text-green-700 mb-3">
            エージェントが1つのAPIを呼ぶだけなら、ユーザーの認可コードフローで取得したトークンを渡せばOK。
          </p>
          <div className="font-mono text-xs bg-white p-3 rounded border border-green-100">
            <pre className="text-green-900">{`ユーザー → アプリ: 「GitHubのコード解説して」
アプリ → セッションからユーザーのGitHub access_tokenを取り出す
アプリ → AIエージェントに access_token を渡す
AIエージェント → GitHub API: Bearer {ユーザーのtoken}
GitHub → AIエージェント: コード（ユーザーの権限範囲内）
AIエージェント → ユーザー: 「このコードは...」

※ これは通常の認可コードフロー。エージェントはtokenの代理利用者。`}</pre>
          </div>
        </div>

        {/* 複雑なケース */}
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded">
          <p className="font-bold text-red-800 mb-2">❌ 複雑なケース: エージェントが複数サービスを経由する</p>
          <p className="text-sm text-red-700 mb-3">
            エージェントがMCPサーバー等を経由して複数のAPIを呼ぶ場合、途中のサーバー間通信は
            クライアントクレデンシャル（マシンtoマシン）になる。するとユーザー情報が消える。
          </p>
          <div className="font-mono text-xs bg-white p-3 rounded border border-red-100">
            <pre className="text-red-900">{`ユーザー ──認可コードフロー──▶ Fitnessエージェント
                                    │
                                    │ MCPクライアント
                                    ▼
                              クライアントクレデンシャル
                                    │
                                    ▼
                               MCPサーバー
                                    │
                              クライアントクレデンシャル
                                    │
                                    ▼
                             Activities API

問題: MCPサーバーやAPIは「元のユーザーが誰か」を知らない！
      → 誰のデータにアクセスしていいのか判断できない
      → ユーザーのID伝搬が別途必要`}</pre>
          </div>
        </div>

        {/* トークン交換による解決 */}
        <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded">
          <p className="font-bold text-purple-800 mb-2">🔄 解決策: トークン交換（OAuth 2.0 Token Exchange）</p>
          <p className="text-sm text-purple-700 mb-3">
            ユーザーのトークンを「別のサービスで使える、ユーザー情報付きのトークン」に交換する。
          </p>
          <div className="font-mono text-xs bg-white p-3 rounded border border-purple-100">
            <pre className="text-purple-900">{`エージェント → 認可サーバー:
  POST /token
  grant_type=token_exchange        ← トークン交換
  subject_token={ユーザーのtoken}   ← 元のユーザー情報
  audience=mcp-server              ← 交換先のサービス

認可サーバー → エージェント:
  { access_token: "ユーザー情報付きの新トークン" }

エージェント → MCPサーバー:
  Bearer {ユーザー情報付きトークン}
  → MCPサーバーは「yoshikawaさんの代理リクエストだ」と分かる`}</pre>
          </div>
        </div>

        {/* AgentCore Identity */}
        <div className="p-4 bg-orange-50 border border-orange-200 rounded">
          <p className="font-bold text-orange-800 mb-2">☁️ AWS AgentCore Identity — この複雑さを隠すサービス</p>
          <p className="text-sm text-orange-700 mb-3">
            上記のトークン交換やID伝搬を自分で実装するのは大変。AgentCore Identityが裏で自動処理してくれる：
          </p>
          <ul className="text-sm text-orange-900 space-y-1">
            <li>• <strong>ユーザーのID伝搬を自動管理</strong> — エージェント→MCP→APIと経由しても「誰のリクエストか」が途切れない</li>
            <li>• <strong>トークン交換を透過的に処理</strong> — 開発者がToken Exchangeを意識しなくてよい</li>
            <li>• <strong>各サービスへのアクセス制御を一元管理</strong> — 誰がどのツールを使えるかをポリシーで定義</li>
          </ul>
          <div className="mt-3 font-mono text-xs bg-white p-3 rounded border border-orange-100">
            <pre className="text-orange-800">{`【AgentCore Identityなし（自前実装）】
  認可コードフロー + トークン交換 + 各サービスの権限設定 + ID伝搬ロジック...

【AgentCore Identityあり】
  ユーザー → エージェント → ツール（MCPサーバー等）
  ※ 途中のトークン管理・ID伝搬はAgentCore Identityにお任せ`}</pre>
          </div>
        </div>
      </div>
    </>
  );
}

function IDTokenExplanation() {
  return (
    <>
      <h2 className="text-lg font-bold mb-4">🪪 IDトークンとは（OIDC）</h2>
      <p className="text-sm text-gray-600 mb-4">
        IDトークンは<strong>「ログインしたのが誰か」を証明する</strong>ためのもの。
        OAuth 2.0だけでは「誰かが許可した」としか分からないが、OIDCのIDトークンにより「誰が」を特定できる。
      </p>

      {/* アクセストークンとの違い */}
      <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded">
        <p className="font-bold text-purple-800 mb-3">🔑 アクセストークン vs 🪪 IDトークン:</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="bg-white p-3 rounded border border-purple-100">
            <p className="font-bold text-purple-700 mb-1">🔑 アクセストークン</p>
            <ul className="text-purple-900 space-y-1 text-xs">
              <li>• 目的: <strong>APIを呼ぶための鍵</strong></li>
              <li>• 中身: 不透明な文字列（中は見ない）</li>
              <li>• 送り先: リソースサーバー（Google Drive等）</li>
              <li>• 例え: 金庫室の入室カード</li>
            </ul>
          </div>
          <div className="bg-white p-3 rounded border border-purple-100">
            <p className="font-bold text-purple-700 mb-1">🪪 IDトークン</p>
            <ul className="text-purple-900 space-y-1 text-xs">
              <li>• 目的: <strong>ログイン者の身元を証明</strong></li>
              <li>• 中身: JWT形式（デコードして中身を読む）</li>
              <li>• 送り先: アプリのサーバー（自分で検証）</li>
              <li>• 例え: 本人確認書類</li>
            </ul>
          </div>
        </div>
      </div>

      {/* JWTの構造 */}
      <div className="mb-6">
        <p className="text-sm font-medium text-gray-600 mb-2">📦 IDトークンの構造（JWT = JSON Web Token）:</p>
        <div className="bg-gray-900 rounded p-4 font-mono text-xs overflow-x-auto">
          <div className="mb-2">
            <span className="text-red-400">eyJhbGciOiJSUzI1NiJ9</span>
            <span className="text-gray-500">.</span>
            <span className="text-yellow-300">eyJpc3MiOiJhY2NvdW50cy5nb29...</span>
            <span className="text-gray-500">.</span>
            <span className="text-green-400">SflKxwRJSMeKKF2QT4fw...</span>
          </div>
          <div className="text-gray-500 mb-3">
            ↑<span className="text-red-400">ヘッダー</span> . <span className="text-yellow-300">ペイロード</span> . <span className="text-green-400">署名</span>
          </div>
          <div className="border-t border-gray-700 pt-3">
            <p className="text-gray-400 mb-1">ペイロード（Base64デコード後）:</p>
            <pre className="text-yellow-200">{`{
  "iss": "accounts.google.com",        // 発行者（Google）
  "sub": "1234567890",                 // ユーザー固有ID
  "aud": "your-client-id",             // 発行先（あなたのアプリ）
  "exp": 1719849600,                   // 有効期限
  "iat": 1719846000,                   // 発行日時
  "email": "yoshikawa@example.com",    // メールアドレス
  "name": "Yoshikawa Kohei",           // 表示名
  "picture": "https://..."             // プロフィール画像
}`}</pre>
          </div>
        </div>
      </div>

      {/* 署名の意味 */}
      <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded text-sm">
        <p className="font-bold text-green-800 mb-2">✍️ 署名はなぜ重要か？</p>
        <ul className="space-y-1 text-green-900">
          <li>• Googleの<strong>秘密鍵</strong>で署名されている</li>
          <li>• アプリはGoogleの<strong>公開鍵</strong>で署名を検証する</li>
          <li>• もし誰かが中身（email等）を書き換えたら、署名が合わなくなり<strong>改ざん検知</strong>できる</li>
          <li>• つまり「本当にGoogleが発行した情報だ」と信頼できる</li>
        </ul>
      </div>

      {/* 使い方の流れ */}
      <div className="mb-4 p-4 bg-orange-50 border border-orange-200 rounded text-sm">
        <p className="font-bold text-orange-800 mb-2">📋 アプリでのIDトークンの使い方:</p>
        <ol className="list-decimal list-inside space-y-1 text-orange-900">
          <li>トークンエンドポイントからIDトークンを受け取る</li>
          <li>署名を検証する（本当にGoogleが発行したか）</li>
          <li><code className="bg-orange-100 px-1 rounded">aud</code> が自分のclient_idと一致するか確認（他のアプリ向けでないか）</li>
          <li><code className="bg-orange-100 px-1 rounded">exp</code> が期限内か確認</li>
          <li>中のemail, nameなどを取り出してセッションに保存</li>
          <li><strong>IDトークン自体はもう破棄してOK</strong>（必要な情報だけ保存）</li>
        </ol>
      </div>

      {/* OAuth vs OIDC */}
      <div className="p-4 bg-blue-50 border border-blue-200 rounded text-sm">
        <p className="font-bold text-blue-800 mb-2">🔄 OAuth 2.0 vs OIDC の関係:</p>
        <div className="bg-white p-3 rounded border border-blue-100 font-mono text-xs">
          <pre className="text-blue-900">{`
┌─────────────────────────────────────┐
│          OIDC（認証 = 誰か）          │
│  ┌───────────────────────────────┐  │
│  │     OAuth 2.0（認可 = 権限）    │  │
│  │                               │  │
│  │  「このアプリにDriveの権限を     │  │
│  │   委譲してよいか？」            │  │
│  └───────────────────────────────┘  │
│                                     │
│  + IDトークン                        │
│  「ログインしたのはこの人です」        │
└─────────────────────────────────────┘

OAuth 2.0 = 認可（何をしていいか）
OIDC      = OAuth 2.0 + 認証（誰なのか）
`}</pre>
        </div>
      </div>

      {/* OAuth vs OIDC ユースケース */}
      <div className="mt-6 border-t border-gray-200 pt-6">
        <h3 className="text-lg font-bold mb-4">📋 OAuth 2.0 と OIDC の使い分け</h3>

        {/* OAuth 2.0のみ */}
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded">
          <p className="font-bold text-blue-800 mb-2">🔓 OAuth 2.0 のみ（認可だけ）を使うケース</p>
          <p className="text-xs text-blue-700 mb-2">「ユーザーが誰かは既に分かっている。APIの権限だけ欲しい」</p>
          <ul className="text-sm text-blue-900 space-y-1">
            <li>• <strong>Slackボットがチャンネルに投稿</strong> — ユーザーの身元確認不要。投稿権限だけ欲しい</li>
            <li>• <strong>カレンダー連携アプリ</strong> — 既にメール/パスワードでログイン済み。Google Calendar APIの権限を追加で欲しい</li>
            <li>• <strong>CIツールがGitHubにデプロイ</strong> — デプロイ権限だけあればよい</li>
            <li>• <strong>サードパーティアプリがTwitterに投稿</strong> — ツイート権限だけ委譲してもらう</li>
          </ul>
          <div className="mt-2 text-xs text-blue-600 font-mono bg-blue-100 p-2 rounded">
            scope = &quot;drive.file&quot;  ← openidなし。IDトークンは返らない。
          </div>
        </div>

        {/* OIDC */}
        <div className="mb-4 p-4 bg-purple-50 border border-purple-200 rounded">
          <p className="font-bold text-purple-800 mb-2">🪪 OIDC（認証 + 認可）を使うケース</p>
          <p className="text-xs text-purple-700 mb-2">「そもそもこの人が誰なのかを確認したい」</p>
          <ul className="text-sm text-purple-900 space-y-1">
            <li>• <strong>「Googleでログイン」ボタン</strong> — 自サービスのアカウント作成のため、ユーザーの身元を確認したい</li>
            <li>• <strong>企業のSSO（シングルサインオン）</strong> — 社内の全アプリで「この人は社員の田中さん」と識別</li>
            <li>• <strong>Auth0, Cognito等のログイン基盤</strong> — ユーザー管理を外部に委託し、ログイン者の情報を受け取る</li>
            <li>• <strong>このアプリ</strong> — Googleに「この人は誰？」と確認した上でDrive権限も貰う</li>
          </ul>
          <div className="mt-2 text-xs text-purple-600 font-mono bg-purple-100 p-2 rounded">
            scope = &quot;openid email profile drive.file&quot;  ← openidあり。IDトークンが返る。
          </div>
        </div>

        {/* 判断フロー */}
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded">
          <p className="font-bold text-green-800 mb-2">🤔 どっちを使う？判断基準:</p>
          <div className="font-mono text-xs bg-white p-3 rounded border border-green-100">
            <pre className="text-green-900">{`「ログインボタンを作りたい」
  → OIDC（scopeにopenidを入れる）

「既存ユーザーに外部API連携を追加したい」
  → OAuth 2.0のみ（openidなし）

「ログインも外部APIも両方」
  → OIDC（scopeにopenid + 必要なAPI権限）

迷ったら → OIDC でOK（OAuth 2.0の機能は全部含む）`}</pre>
          </div>
        </div>

        {/* ログインだけの場合のアクセストークン */}
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded text-sm">
          <p className="font-bold text-yellow-800 mb-2">💡 ログインだけの場合、アクセストークンはどうなる？</p>
          <ul className="space-y-1 text-yellow-900">
            <li>• アクセストークンは<strong>必ず発行される</strong>（OAuthの仕組み上避けられない）</li>
            <li>• ただし<strong>使わなくてもいい</strong>。IDトークンでユーザー確認したら捨ててOK</li>
            <li>• scope=&quot;openid email profile&quot; のアクセストークンは、userinfoエンドポイントを呼ぶくらいしかできない</li>
            <li>• IDトークンに既にemail, name, pictureが入っているので、わざわざ使う必要がない</li>
          </ul>
        </div>
      </div>
    </>
  );
}

function SSODiagram() {
  return (
    <>
      <h2 className="text-lg font-bold mb-4">🔗 SSO（シングルサインオン）</h2>
      <p className="text-sm text-gray-600 mb-4">
        <strong>1回ログインすれば複数のアプリを使える</strong>というユーザー体験。
        OIDCはそれを実現する技術的な仕組みの1つ。
      </p>

      {/* SSOなし vs SSOあり */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-red-50 border border-red-200 rounded">
          <p className="font-bold text-red-800 mb-2">❌ SSOなし</p>
          <div className="text-sm text-red-900 space-y-1">
            <p>Slack → ID/PW入力</p>
            <p>GitHub → 別のID/PW入力</p>
            <p>AWS → また別のID/PW入力</p>
            <p>Jira → また別の...</p>
          </div>
          <p className="text-xs text-red-600 mt-2">😫 サービスごとに認証情報を管理</p>
        </div>
        <div className="p-4 bg-green-50 border border-green-200 rounded">
          <p className="font-bold text-green-800 mb-2">✅ SSOあり（例: Okta）</p>
          <div className="text-sm text-green-900 space-y-1">
            <p>Okta → 1回だけID/PW入力</p>
            <p>Slack → 「Oktaでログイン」→ 即OK ✅</p>
            <p>GitHub → 「Oktaでログイン」→ 即OK ✅</p>
            <p>AWS → 「Oktaでログイン」→ 即OK ✅</p>
          </div>
          <p className="text-xs text-green-600 mt-2">😊 1回ログインすれば全部使える</p>
        </div>
      </div>

      {/* SSOの裏側 */}
      <div className="mb-6">
        <h3 className="font-bold text-gray-700 mb-3">🔍 SSOの裏側で何が起きているか:</h3>
        <div className="overflow-x-auto">
          <div className="min-w-[650px] font-mono text-xs leading-relaxed bg-gray-50 p-4 rounded">
            <pre className="text-gray-700">{`
┌──────────┐    ┌──────────┐    ┌────────────────────┐
│ ユーザー   │    │  Slack    │    │ Okta（IdP）         │
│(ブラウザ)  │    │  (SP/RP)  │    │ ※セッションあり     │
└─────┬────┘    └────┬─────┘    └─────────┬──────────┘
      │               │                     │
      │ 「Slackを開く」 │                     │
      │──────────────▶│                     │
      │               │                     │
      │               │ OIDCの認可コード       │
      │               │ フローを開始          │
      │               │────────────────────▶│
      │               │                     │
      │ リダイレクト    │                     │
      │──────────────────────────────────────▶│
      │               │                     │
      │               │  Oktaのセッション確認   │
      │               │  「あ、さっきログイン  │
      │               │   済みのブラウザだ」   │
      │               │                     │
      │ ★パスワード入力不要！自動で認可コード返却  │
      │◀──────────────────────────────────────│
      │               │                     │
      │ /callback?code=xxx                   │
      │──────────────▶│                     │
      │               │ トークン交換          │
      │               │────────────────────▶│
      │               │ IDトークン返却        │
      │               │◀────────────────────│
      │               │                     │
      │ ログイン完了    │ 「yoshikawaさんだ」   │
      │◀──────────────│                     │
      │               │                     │
      │ ※ 2つ目以降のアプリでも同じ流れ          │
      │   → Oktaにセッションがあるので          │
      │     毎回パスワード入力なしでログイン      │
`}</pre>
          </div>
        </div>
      </div>

      {/* 用語 */}
      <div className="mb-6">
        <h3 className="font-bold text-gray-700 mb-3">📖 登場する用語:</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-200 px-3 py-2 text-left">用語</th>
                <th className="border border-gray-200 px-3 py-2 text-left">役割</th>
                <th className="border border-gray-200 px-3 py-2 text-left">例</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-200 px-3 py-2 font-medium">IdP（Identity Provider）</td>
                <td className="border border-gray-200 px-3 py-2">「この人は誰か」を管理する側</td>
                <td className="border border-gray-200 px-3 py-2">Google, Okta, Azure AD, Cognito</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-200 px-3 py-2 font-medium">SP/RP（Service Provider）</td>
                <td className="border border-gray-200 px-3 py-2">ログインさせてもらう側</td>
                <td className="border border-gray-200 px-3 py-2">Slack, GitHub, 自社アプリ</td>
              </tr>
              <tr>
                <td className="border border-gray-200 px-3 py-2 font-medium">セッション</td>
                <td className="border border-gray-200 px-3 py-2">IdPが「このブラウザはログイン済み」と覚えている</td>
                <td className="border border-gray-200 px-3 py-2">Oktaのセッション Cookie</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* SSOを実現するプロトコル */}
      <div className="mb-6">
        <h3 className="font-bold text-gray-700 mb-3">🛠️ SSOを実現するプロトコル:</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-200 px-3 py-2 text-left">プロトコル</th>
                <th className="border border-gray-200 px-3 py-2 text-left">特徴</th>
                <th className="border border-gray-200 px-3 py-2 text-left">使う場面</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-200 px-3 py-2 font-medium">OIDC</td>
                <td className="border border-gray-200 px-3 py-2">OAuth 2.0ベース、JSON、モダン</td>
                <td className="border border-gray-200 px-3 py-2">Web/モバイル、新しいシステム</td>
              </tr>
              <tr className="bg-gray-50">
                <td className="border border-gray-200 px-3 py-2 font-medium">SAML</td>
                <td className="border border-gray-200 px-3 py-2">XMLベース、古いが企業で普及</td>
                <td className="border border-gray-200 px-3 py-2">大企業の既存システム、AWS IAM</td>
              </tr>
              <tr>
                <td className="border border-gray-200 px-3 py-2 font-medium">Kerberos</td>
                <td className="border border-gray-200 px-3 py-2">Windows環境特化、チケット方式</td>
                <td className="border border-gray-200 px-3 py-2">Active Directory環境</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* このアプリとの関係 */}
      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded text-sm">
        <p className="font-bold text-blue-800 mb-2">🖥️ このアプリとSSOの関係:</p>
        <div className="font-mono text-xs bg-white p-3 rounded border border-blue-100 mb-3">
          <pre className="text-blue-900">{`このアプリ: Google（IdP）にOIDCでログイン

もし別のアプリも「Googleでログイン」を使っていたら:
  アプリA → 「Googleでログイン」→ Googleにログイン → OK
  アプリB → 「Googleでログイン」→ Googleにセッションあり → 即OK ✅
  
  → 1回Googleにログインすれば両方使える = SSO`}</pre>
        </div>
        <p className="text-blue-700">
          つまり<strong>「Googleでログイン」ボタンは、GoogleをIdPとしたSSOの一種</strong>です。
        </p>
      </div>

      {/* SSOの仕組みまとめ */}
      <div className="p-4 bg-purple-50 border border-purple-200 rounded text-sm">
        <p className="font-bold text-purple-800 mb-2">🎯 SSOが成り立つ条件:</p>
        <ul className="space-y-1 text-purple-900">
          <li>• 複数のアプリが<strong>同じIdP</strong>を使っている</li>
          <li>• IdPに<strong>セッション</strong>が残っている（ログイン済み状態）</li>
          <li>• 2つ目以降のアプリではIdPのセッションがあるので<strong>パスワード入力をスキップ</strong></li>
          <li>• 裏で走っているのはOIDC（またはSAML）の認証フロー。ユーザーからは「一瞬で入れた」ように見える</li>
        </ul>
      </div>
    </>
  );
}
