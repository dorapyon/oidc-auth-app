"use client";

import { useState, useEffect, useCallback } from "react";
import { FlowStep } from "@/types/oauth";
import { FlowStepCard } from "@/components/FlowStepCard";
import { FileUpload } from "@/components/FileUpload";
import { FlowDiagram } from "@/components/FlowDiagram";
import { TokenStorage } from "@/components/TokenStorage";

export default function Home() {
  const [steps, setSteps] = useState<FlowStep[]>([]);
  const [hasToken, setHasToken] = useState(false);
  const [tokenStorage, setTokenStorage] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchFlow = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/flow");
      const data = await res.json();
      setSteps(data.steps);
      setHasToken(data.hasToken);
      if (data.tokenStorage) {
        setTokenStorage(data.tokenStorage);
      }
    } catch (e) {
      console.error("フロー取得エラー:", e);
    }
  }, []);

  useEffect(() => {
    fetchFlow();
  }, [fetchFlow]);

  // URLパラメータをチェック（認証後のリダイレクト）
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("authenticated") === "true" || params.get("error")) {
      fetchFlow();
      // URLをクリーンに
      window.history.replaceState({}, "", "/");
    }
  }, [fetchFlow]);

  const handleLogin = () => {
    setLoading(true);
    window.location.href = "/auth-redirect";
  };

  const handleReset = async () => {
    setSteps([]);
    setHasToken(false);
    window.location.href = "/auth-redirect";
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* ヘッダー */}
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            🔐 OAuth 2.0 / OIDC フロー可視化デモ
          </h1>
          <p className="text-gray-600">
            Google OAuth 2.0 認可コードフロー + OIDC の各ステップをリアルタイムで確認できます。
            <br />
            最終的に取得したアクセストークンで Google Drive に画像をアップロードします。
          </p>
        </header>

        {/* フロー全体図 */}
        <FlowDiagram />

        {/* アクションエリア */}
        <div className="mb-8 flex gap-4 items-center">
          {!hasToken ? (
            <button
              onClick={handleLogin}
              disabled={loading}
              className={`px-6 py-3 rounded-lg font-medium text-white transition shadow ${
                loading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {loading ? "⏳ リダイレクト中..." : "🚀 Googleでログイン（フロー開始）"}
            </button>
          ) : (
            <>
              <span className="text-green-600 font-medium">✅ 認証済み（アクセストークン取得完了）</span>
              <button
                onClick={handleReset}
                className="px-4 py-2 text-sm bg-gray-200 rounded hover:bg-gray-300 transition"
              >
                🔄 最初からやり直す
              </button>
            </>
          )}
        </div>

        {/* トークン保存状況の可視化（トークン取得後に表示） */}
        {hasToken && tokenStorage && (
          <TokenStorage tokenStorage={tokenStorage as never} />
        )}

        {/* ファイルアップロード（トークン取得後に表示） */}
        {hasToken && (
          <div className="mb-8">
            <FileUpload onUploadComplete={fetchFlow} />
          </div>
        )}

        {/* フローステップ一覧 */}
        {steps.length > 0 && (
          <div>
            <h2 className="text-xl font-bold mb-4 text-gray-800">
              📋 認証フローのログ（実際のリクエスト/レスポンス）
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              各ステップの「詳細を見る」をクリックすると、実際にやり取りされたHTTPリクエスト/レスポンスの中身を確認できます。
            </p>
            <div className="pl-4">
              {steps.map((step, i) => (
                <FlowStepCard key={step.id} step={step} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* 説明 */}
        {steps.length === 0 && !hasToken && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <h2 className="text-lg font-bold mb-3">💡 使い方</h2>
            <ol className="list-decimal list-inside space-y-2 text-gray-700">
              <li>上の「Googleでログイン」ボタンをクリックして認証フローを開始</li>
              <li>Googleの同意画面で許可を与える</li>
              <li>リダイレクト後、各ステップのリクエスト/レスポンスがタイムラインで表示される</li>
              <li>認証完了後、画像をアップロードしてAPIコールのフローも確認</li>
            </ol>
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
              ⚠️ 事前に <code className="bg-yellow-100 px-1 rounded">.env.local</code> に
              Google Cloud ConsoleのクライアントIDとシークレットを設定してください。
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
