// OAuth/OIDCフローの各ステップを記録する型定義

export type FlowStepType =
  | "auth_request"      // 1. 認可リクエスト
  | "user_consent"      // 2. ユーザー同意
  | "callback"          // 3. コールバック（認可コード受領）
  | "token_exchange"    // 4. トークン交換
  | "token_response"    // 5. トークンレスポンス
  | "api_call"          // 6. API呼び出し（Google Drive）
  | "api_response";     // 7. API レスポンス

export interface FlowStep {
  id: string;
  type: FlowStepType;
  timestamp: string;
  title: string;
  description: string;
  // 送信したリクエスト or 受信したレスポンスの詳細
  request?: {
    method: string;
    url: string;
    headers?: Record<string, string>;
    body?: Record<string, string>;
  };
  response?: {
    status?: number;
    headers?: Record<string, string>;
    body?: Record<string, unknown>;
  };
  // どのアクター間の通信か
  from: "app" | "google" | "user" | "drive";
  to: "app" | "google" | "user" | "drive";
}

export interface TokenSet {
  access_token: string;
  refresh_token?: string;
  id_token?: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

export interface IDTokenPayload {
  iss: string;     // 発行者
  sub: string;     // ユーザーID
  aud: string;     // クライアントID
  exp: number;     // 有効期限
  iat: number;     // 発行日時
  email?: string;
  name?: string;
  picture?: string;
}
