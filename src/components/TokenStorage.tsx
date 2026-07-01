"use client";

interface TokenInfo {
  exists: boolean;
  location: string;
  preview: string | null;
  purpose: string;
  lifetime: string;
  danger: string;
}

interface TokenStorageProps {
  tokenStorage: {
    access_token: TokenInfo;
    refresh_token: TokenInfo;
    id_token: TokenInfo;
  };
}

export function TokenStorage({ tokenStorage }: TokenStorageProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm mb-8">
      <h2 className="text-lg font-bold mb-2">🗄️ トークンの保存場所</h2>
      <p className="text-sm text-gray-500 mb-4">
        トークンは<strong>すべてサーバー側に保管</strong>されています。ブラウザには一切送信されていません。
      </p>

      {/* サーバー vs ブラウザ の図解 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* サーバー側 */}
        <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">🖥️</span>
            <h3 className="font-bold text-green-800">サーバー側（安全）</h3>
          </div>
          <ul className="space-y-2 text-sm">
            {tokenStorage.access_token.exists && (
              <li className="flex items-start gap-2">
                <span className="text-green-600">🔑</span>
                <div>
                  <span className="font-medium">access_token</span>
                  <div className="text-xs text-gray-500 font-mono mt-0.5">
                    {tokenStorage.access_token.preview}
                  </div>
                </div>
              </li>
            )}
            {tokenStorage.refresh_token.exists && (
              <li className="flex items-start gap-2">
                <span className="text-green-600">🔄</span>
                <div>
                  <span className="font-medium">refresh_token</span>
                  <div className="text-xs text-gray-500 font-mono mt-0.5">
                    {tokenStorage.refresh_token.preview}
                  </div>
                </div>
              </li>
            )}
            {tokenStorage.id_token.exists && (
              <li className="flex items-start gap-2">
                <span className="text-green-600">🪪</span>
                <div>
                  <span className="font-medium">id_token</span>
                  <div className="text-xs text-gray-500 font-mono mt-0.5">
                    {tokenStorage.id_token.preview}
                  </div>
                </div>
              </li>
            )}
          </ul>
          <div className="mt-3 text-xs text-green-700 bg-green-100 p-2 rounded">
            ✅ 外部から直接アクセス不可。アプリのコードだけが触れる。
          </div>
        </div>

        {/* ブラウザ側 */}
        <div className="border-2 border-red-200 bg-red-50 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">🌐</span>
            <h3 className="font-bold text-red-800">ブラウザ側（あなたの画面）</h3>
          </div>
          <div className="text-sm text-gray-600 space-y-2">
            <p className="flex items-center gap-2">
              <span>🍪</span>
              <span>Cookie: <code className="bg-red-100 px-1 rounded text-xs">session_id=abc123</code></span>
            </p>
            <p className="text-xs text-gray-500 mt-2">
              ブラウザが持っているのはセッションIDだけ。<br />
              トークン自体はブラウザに存在しません。
            </p>
          </div>
          <div className="mt-3 text-xs text-red-700 bg-red-100 p-2 rounded">
            ⚠️ ブラウザはXSS攻撃やブラウザ拡張で中身を読まれる危険がある場所。
          </div>
        </div>
      </div>

      {/* 各トークンの詳細説明 */}
      <div className="space-y-3">
        <h3 className="font-bold text-gray-700 text-sm">📖 各トークンの役割:</h3>
        
        <TokenDetailRow
          icon="🔑"
          name="アクセストークン"
          info={tokenStorage.access_token}
          color="blue"
        />
        <TokenDetailRow
          icon="🔄"
          name="リフレッシュトークン"
          info={tokenStorage.refresh_token}
          color="purple"
        />
        <TokenDetailRow
          icon="🪪"
          name="IDトークン (OIDC)"
          info={tokenStorage.id_token}
          color="orange"
        />
      </div>

      {/* やってはいけないこと */}
      <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="font-bold text-red-800 mb-2">🚫 本番でやってはいけない保存方法:</p>
        <ul className="text-sm text-red-700 space-y-1">
          <li>• <code className="bg-red-100 px-1 rounded">localStorage</code> にトークンを保存 → XSSで一発で盗まれる</li>
          <li>• JavaScriptから読めるCookieにトークンを保存 → 同上</li>
          <li>• フロントエンドにリフレッシュトークンを渡す → 盗まれたら長期間アクセスし放題</li>
        </ul>
      </div>
    </div>
  );
}

function TokenDetailRow({ icon, name, info, color }: {
  icon: string;
  name: string;
  info: TokenInfo;
  color: string;
}) {
  const bgColor = `bg-${color}-50`;
  const borderColor = `border-${color}-200`;

  return (
    <div className={`${bgColor} border ${borderColor} rounded p-3`}>
      <div className="flex items-center justify-between mb-1">
        <span className="font-medium text-sm">{icon} {name}</span>
        <span className={`text-xs px-2 py-0.5 rounded ${info.exists ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
          {info.exists ? "✅ 保存済み" : "未取得"}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs text-gray-600 mt-2">
        <div>
          <span className="text-gray-400">目的:</span><br />
          {info.purpose}
        </div>
        <div>
          <span className="text-gray-400">有効期限:</span><br />
          {info.lifetime}
        </div>
        <div>
          <span className="text-gray-400">漏洩リスク:</span><br />
          <span className="text-red-600">{info.danger}</span>
        </div>
      </div>
    </div>
  );
}
