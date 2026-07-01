"use client";

import { useEffect, useState } from "react";

interface AuthData {
  authUrl: string;
  params: Record<string, string>;
}

export default function AuthRedirectPage() {
  const [authData, setAuthData] = useState<AuthData | null>(null);
  const [countdown, setCountdown] = useState(15);
  const [loading, setLoading] = useState(true);

  // ログインAPIを呼んで認可URLを取得
  useEffect(() => {
    async function fetchAuthData() {
      const res = await fetch("/api/auth/login");
      const data = await res.json();
      setAuthData(data);
      setLoading(false);
    }
    fetchAuthData();
  }, []);

  // カウントダウン
  useEffect(() => {
    if (loading || !authData) return;
    if (countdown <= 0) {
      handleRedirect();
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, loading, authData]);

  const handleRedirect = () => {
    if (authData) {
      window.location.href = authData.authUrl;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">認可リクエストを準備中...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-lg p-8 shadow-lg max-w-3xl w-full">

        {/* ヘッダー */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-bold">
            1
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            🚀 認可リクエスト：これからGoogleにリダイレクトします
          </h1>
        </div>

        {/* 説明 */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="font-bold text-blue-800 mb-2">📝 今から何が起きるか:</p>
          <p className="text-blue-700 text-sm">
            ブラウザが <strong>Googleの認可エンドポイント</strong> にリダイレクトされます。<br />
            アプリは以下のパラメータをURLに付けて「このユーザーの権限をください」とGoogleに依頼します。
          </p>
        </div>

        {/* リダイレクトの仕組み */}
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
          <p className="font-bold text-orange-800 mb-2">🔀 リダイレクトとは？（今まさにこれから起きること）</p>
          <div className="text-sm text-orange-900 space-y-2">
            <p>あなたが「Googleの認可画面に移動する」ボタンを押すと：</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>ブラウザが下記URLに自動的に移動します（= <strong>リダイレクト</strong>）</li>
              <li>Googleの同意画面が表示されます</li>
              <li>同意後、Googleが再びブラウザを <code className="bg-orange-100 px-1 rounded">http://localhost:3000/callback</code> にリダイレクト（戻す）します</li>
            </ol>
            <p className="mt-2 text-xs text-orange-700">
              💡 つまりブラウザは <strong>アプリ → Google → アプリ</strong> と2回リダイレクトされます。
              認可コードは2回目のリダイレクトのURLパラメータに付いてきます。
            </p>
          </div>
        </div>

        {/* リダイレクト先URL */}
        <div className="mb-6">
          <p className="text-sm font-medium text-gray-600 mb-2">📍 リダイレクト先のURL:</p>
          <div className="bg-gray-900 text-green-300 rounded p-3 font-mono text-xs break-all">
            <span className="text-yellow-300">GET </span>
            <span className="text-gray-400">https://accounts.google.com/o/oauth2/v2/auth</span>
            <span className="text-gray-500">?パラメータ...</span>
          </div>
        </div>

        {/* パラメータ一覧 */}
        {authData && (
          <div className="mb-6">
            <p className="text-sm font-medium text-gray-600 mb-2">📦 送信するパラメータ:</p>
            <div className="bg-gray-900 rounded p-4 font-mono text-xs space-y-2 overflow-x-auto">
              {Object.entries(authData.params).map(([key, value]) => (
                <div key={key} className="flex">
                  <span className="text-yellow-300 min-w-[180px]">{key}</span>
                  <span className="text-gray-500 mx-2">=</span>
                  <span className={getParamColor(key)}>{formatParamValue(key, value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 各パラメータの意味 */}
        <div className="mb-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
          <p className="font-bold text-gray-700 mb-2">💡 パラメータの意味:</p>
          <ul className="text-sm text-gray-600 space-y-1">
            <li><code className="bg-gray-200 px-1 rounded">client_id</code> → アプリの身分証明書（「私はこのアプリです」）</li>
            <li><code className="bg-gray-200 px-1 rounded">redirect_uri</code> → 認可コードの返送先（「ここに返事をください」）</li>
            <li><code className="bg-gray-200 px-1 rounded">response_type=code</code> → 認可コードフローを使う宣言</li>
            <li><code className="bg-gray-200 px-1 rounded">scope</code> → 要求する権限の範囲</li>
            <li><code className="bg-gray-200 px-1 rounded">state</code> → CSRF攻撃を防ぐランダム値</li>
            <li><code className="bg-gray-200 px-1 rounded">code_challenge</code> → PKCE用。認可コード横取りを防ぐ</li>
            <li><code className="bg-gray-200 px-1 rounded">access_type=offline</code> → リフレッシュトークンも欲しい</li>
            <li><code className="bg-gray-200 px-1 rounded">prompt=consent</code> → 毎回同意画面を表示（デモ用）</li>
          </ul>
        </div>

        {/* ボタン */}
        <div className="flex items-center justify-between">
          <button
            onClick={handleRedirect}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition shadow"
          >
            🔗 Googleの認可画面に移動する
          </button>
          <span className="text-sm text-gray-400">
            自動で移動します ({countdown}秒)
          </span>
        </div>

        {/* 補足 */}
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-800">
          💡 この後Googleの同意画面が表示されます。「許可」を押すと、Googleが認可コードをブラウザ経由でアプリに返します。
        </div>
      </div>
    </div>
  );
}

function getParamColor(key: string): string {
  switch (key) {
    case "client_id": return "text-cyan-300";
    case "scope": return "text-green-300";
    case "state": return "text-purple-300";
    case "code_challenge": return "text-orange-300";
    case "redirect_uri": return "text-pink-300";
    default: return "text-gray-300";
  }
}

function formatParamValue(key: string, value: string): string {
  if (key === "scope") {
    return value.split(" ").join("\n                                     ");
  }
  if (value.length > 60) {
    return value.substring(0, 60) + "...";
  }
  return value;
}
