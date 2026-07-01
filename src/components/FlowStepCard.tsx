"use client";

import { FlowStep } from "@/types/oauth";

interface FlowStepCardProps {
  step: FlowStep;
  index: number;
}

export function FlowStepCard({ step, index }: FlowStepCardProps) {
  const directionLabel = `${getActorLabel(step.from)} → ${getActorLabel(step.to)}`;

  const bgColor = getBgColor(step.type);
  const borderColor = getBorderColor(step.type);

  return (
    <div className={`relative border-l-4 ${borderColor} ${bgColor} rounded-lg p-4 mb-4 shadow-sm`}>
      {/* 順番の丸 */}
      <div className="absolute -left-4 top-4 w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold">
        {index + 1}
      </div>

      {/* ヘッダー */}
      <div className="ml-4">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-bold text-lg">{step.title}</h3>
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            {directionLabel}
          </span>
        </div>
        <p className="text-sm text-gray-600 mb-3">{step.description}</p>

        {/* リクエスト詳細 */}
        {step.request && (
          <details className="mb-2">
            <summary className="cursor-pointer text-sm font-medium text-blue-700 hover:text-blue-900">
              📤 リクエスト詳細を見る
            </summary>
            <div className="mt-2 bg-gray-900 text-green-300 rounded p-3 text-xs font-mono overflow-x-auto">
              <div className="text-yellow-300 mb-1">
                {step.request.method} {step.request.url.length > 80 ? step.request.url.substring(0, 80) + "..." : step.request.url}
              </div>
              {step.request.headers && Object.keys(step.request.headers).length > 0 && (
                <div className="mb-1">
                  {Object.entries(step.request.headers).map(([k, v]) => (
                    <div key={k} className="text-gray-400">
                      {k}: {v}
                    </div>
                  ))}
                </div>
              )}
              {step.request.body && (
                <pre className="text-green-200 whitespace-pre-wrap">
                  {JSON.stringify(step.request.body, null, 2)}
                </pre>
              )}
            </div>
          </details>
        )}

        {/* レスポンス詳細 */}
        {step.response && (
          <details className="mb-2">
            <summary className="cursor-pointer text-sm font-medium text-green-700 hover:text-green-900">
              📥 レスポンス詳細を見る
            </summary>
            <div className="mt-2 bg-gray-900 text-green-300 rounded p-3 text-xs font-mono overflow-x-auto">
              {step.response.status && (
                <div className={`mb-1 ${step.response.status < 400 ? "text-green-400" : "text-red-400"}`}>
                  HTTP {step.response.status}
                </div>
              )}
              {step.response.body && (
                <pre className="text-green-200 whitespace-pre-wrap">
                  {JSON.stringify(step.response.body, null, 2)}
                </pre>
              )}
            </div>
          </details>
        )}

        {/* タイムスタンプ */}
        <div className="text-xs text-gray-400 mt-2">
          {new Date(step.timestamp).toLocaleTimeString("ja-JP")}
        </div>
      </div>
    </div>
  );
}

function getActorLabel(actor: string): string {
  switch (actor) {
    case "app": return "🖥️ アプリ";
    case "google": return "🔐 Google認可サーバー";
    case "user": return "👤 ユーザー";
    case "drive": return "📁 Google Drive";
    default: return actor;
  }
}

function getBgColor(type: string): string {
  switch (type) {
    case "auth_request": return "bg-blue-50";
    case "callback": return "bg-yellow-50";
    case "token_exchange": return "bg-purple-50";
    case "token_response": return "bg-green-50";
    case "api_call": return "bg-orange-50";
    case "api_response": return "bg-emerald-50";
    default: return "bg-gray-50";
  }
}

function getBorderColor(type: string): string {
  switch (type) {
    case "auth_request": return "border-blue-500";
    case "callback": return "border-yellow-500";
    case "token_exchange": return "border-purple-500";
    case "token_response": return "border-green-500";
    case "api_call": return "border-orange-500";
    case "api_response": return "border-emerald-500";
    default: return "border-gray-500";
  }
}
