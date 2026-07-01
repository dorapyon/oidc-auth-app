// ステップ1: 認可リクエストのデータを生成して返す（リダイレクトはフロント側で行う）
import { NextResponse } from "next/server";
import { GOOGLE_OAUTH_CONFIG } from "@/lib/oauth-config";
import { addFlowStep, clearFlowSteps } from "@/lib/flow-store";
import crypto from "crypto";

export async function GET() {
  // 新しいフローを開始するので前回のログをクリア
  clearFlowSteps();

  // CSRF対策の state パラメータを生成
  const state = crypto.randomBytes(16).toString("hex");

  // PKCE（Proof Key for Code Exchange）の code_verifier を生成
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  // 認可URLのパラメータ
  const params = {
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: GOOGLE_OAUTH_CONFIG.redirectUri,
    response_type: "code",
    scope: GOOGLE_OAUTH_CONFIG.scopes.join(" "),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    access_type: "offline",
    prompt: "consent",
  };

  const queryString = new URLSearchParams(params).toString();
  const authUrl = `${GOOGLE_OAUTH_CONFIG.authorizationEndpoint}?${queryString}`;

  // フローログに記録
  addFlowStep({
    id: "step-1",
    type: "auth_request",
    timestamp: new Date().toISOString(),
    title: "① 認可リクエスト",
    description:
      "アプリがGoogleの認可エンドポイントにリダイレクト。ユーザーに同意を求めます。",
    request: {
      method: "GET (リダイレクト)",
      url: authUrl,
      headers: {},
      body: {
        client_id: process.env.GOOGLE_CLIENT_ID!,
        redirect_uri: GOOGLE_OAUTH_CONFIG.redirectUri,
        response_type: "code",
        scope: GOOGLE_OAUTH_CONFIG.scopes.join(" "),
        state: state,
        code_challenge: codeChallenge,
        code_challenge_method: "S256",
        access_type: "offline",
        prompt: "consent",
      },
    },
    from: "app",
    to: "google",
  });

  // JSON でリダイレクト先URLとパラメータを返す（リダイレクトはフロント側で行う）
  const response = NextResponse.json({
    authUrl,
    params,
  });

  // state と code_verifier をクッキーに保存
  response.cookies.set("oauth_state", state, {
    httpOnly: true,
    secure: false,
    maxAge: 600,
    path: "/",
  });
  response.cookies.set("code_verifier", codeVerifier, {
    httpOnly: true,
    secure: false,
    maxAge: 600,
    path: "/",
  });

  return response;
}
