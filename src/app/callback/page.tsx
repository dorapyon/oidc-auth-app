"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function CallbackContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const [step, setStep] = useState<"showing" | "exchanging" | "done">("showing");
  const [countdown, setCountdown] = useState(10);

  // カウントダウン
  useEffect(() => {
    if (step !== "showing") return;
    if (countdown <= 0) {
      handleProceed();
      return;
    }
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, step]);

  const handleProceed = async () => {
    setStep("exchanging");
    // サーバー側のトークン交換APIを呼ぶ
    const res = await fetch(`/api/auth/exchange?code=${encodeURIComponent(code || "")}&state=${encodeURIComponent(state || "")}`);
    const data = await res.json();
    if (data.success) {
      setStep("done");
      setTimeout(() => {
        window.location.href = "/?authenticated=true";
      }, 1500);
    } else {
      window.location.href = `/?error=${data.error || "exchange_failed"}`;
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-lg p-8 shadow-lg max-w-2xl w-full">
          <h1 className="text-2xl font-bold text-red-600">❌ エラーが発生しました</h1>
          <p className="mt-4 text-gray-700">エラー: {error}</p>
          <a href="/" className="mt-4 inline-block text-blue-600 underline">トップに戻る</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-lg p-8 shadow-lg max-w-3xl w-full">

        {/* ステップ表示 */}
        <div className="flex items-center gap-3 mb-6">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${step === "showing" ? "bg-yellow-500" : "bg-green-500"}`}>
            {step === "showing" ? "!" : "✓"}
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            {step === "showing" && "🔍 ブラウザに認可コードが届いています！"}
            {step === "exchanging" && "⏳ トークン交換中..."}
            {step === "done" && "✅ トークン取得完了！"}
          </h1>
        </div>

        {step === "showing" && (
          <>
            {/* 重要な説明 */}
            <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 mb-6">
              <p className="font-bold text-yellow-800 mb-2">👆 今、ブラウザのアドレスバーを見てください！</p>
              <p className="text-yellow-700 text-sm">
                URLに <code className="bg-yellow-100 px-1 rounded">code=...</code> というパラメータが入っています。<br />
                これがGoogleから返された<strong>認可コード</strong>です。ブラウザを経由してアプリに届いています。
              </p>
            </div>

            {/* 現在のURL表示 */}
            <div className="mb-6">
              <p className="text-sm font-medium text-gray-600 mb-2">📍 現在のブラウザのURL:</p>
              <div className="bg-gray-900 text-green-300 rounded p-3 font-mono text-xs break-all">
                <span className="text-gray-400">http://localhost:3000/callback?</span>
                <span className="text-yellow-300">code=</span>
                <span className="text-green-300">{code?.substring(0, 40)}...</span>
                <span className="text-gray-400">&amp;</span>
                <span className="text-blue-300">state=</span>
                <span className="text-blue-200">{state}</span>
              </div>
            </div>

            {/* 解説 */}
            <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6 space-y-3">
              <h3 className="font-bold text-gray-800">📝 今何が起きたか:</h3>
              <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                <li>あなたがGoogleの同意画面で「許可」を押した</li>
                <li>Googleが <code className="bg-gray-100 px-1 rounded">HTTP 302</code> レスポンスを返した<br />
                  <span className="text-gray-500 ml-5">→ Location: http://localhost:3000/callback?code=xxx</span>
                </li>
                <li><strong>ブラウザが自動的にそのURLに移動した</strong>（今ここ）</li>
                <li>つまり、認可コードは<strong>ブラウザのURL経由で</strong>アプリに届いた</li>
              </ol>
            </div>

            {/* セキュリティの説明 */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="font-bold text-blue-800 mb-2">🔒 なぜこれが安全なのか？</p>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• この認可コードは<strong>単体では無価値</strong>です</li>
                <li>• トークンに交換するには <code className="bg-blue-100 px-1 rounded">client_secret</code>（サーバーにしかない秘密鍵）が必要</li>
                <li>• 数分で失効するので、盗まれても時間切れになる</li>
                <li>• PKCE の code_verifier も必要（このアプリだけが知っている値）</li>
              </ul>
            </div>

            {/* 次のステップ */}
            <div className="flex items-center justify-between">
              <button
                onClick={handleProceed}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition shadow"
              >
                🔄 次へ: サーバーでトークン交換を実行する
              </button>
              <span className="text-sm text-gray-400">
                自動で進みます ({countdown}秒)
              </span>
            </div>
          </>
        )}

        {step === "exchanging" && (
          <div className="text-center py-8">
            <div className="animate-spin text-4xl mb-4">🔄</div>
            <p className="text-gray-600">
              サーバーがGoogleのトークンエンドポイントに直接通信しています...<br />
              <span className="text-sm text-gray-500">（この通信はブラウザを経由しません）</span>
            </p>
          </div>
        )}

        {step === "done" && (
          <div className="text-center py-8">
            <div className="text-4xl mb-4">🎉</div>
            <p className="text-gray-600">
              アクセストークンを取得しました！メインページに戻ります...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">読み込み中...</p>
      </div>
    }>
      <CallbackContent />
    </Suspense>
  );
}
