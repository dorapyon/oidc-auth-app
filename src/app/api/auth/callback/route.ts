// ⚠️ このルートは /callback ページ + /api/auth/exchange に置き換えられました
// ステップ2-3: Googleからのコールバック → トークン交換
import { NextRequest, NextResponse } from "next/server";
import { GOOGLE_OAUTH_CONFIG } from "@/lib/oauth-config";
import { addFlowStep, setTokenData } from "@/lib/flow-store";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  // エラーチェック
  if (error) {
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_BASE_URL}/?error=${error}`
    );
  }

  // state の検証（CSRF対策）
  const savedState = request.cookies.get("oauth_state")?.value;
  if (!state || state !== savedState) {
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_BASE_URL}/?error=state_mismatch`
    );
  }

  // code_verifier を取得（PKCE）
  const codeVerifier = request.cookies.get("code_verifier")?.value;

  // フローログ: コールバック受信
  addFlowStep({
    id: "step-2",
    type: "callback",
    timestamp: new Date().toISOString(),
    title: "② コールバック（認可コード受領）",
    description:
      "ユーザーが同意した後、Googleが認可コードをアプリにリダイレクトで返却。",
    response: {
      status: 302,
      body: {
        code: code ? `${code.substring(0, 20)}...（セキュリティのため省略）` : "",
        state: state,
      },
    },
    from: "google",
    to: "app",
  });

  // ステップ3: 認可コードをアクセストークンに交換
  const tokenRequestBody = {
    code: code!,
    client_id: process.env.GOOGLE_CLIENT_ID!,
    client_secret: process.env.GOOGLE_CLIENT_SECRET!,
    redirect_uri: GOOGLE_OAUTH_CONFIG.redirectUri,
    grant_type: "authorization_code",
    code_verifier: codeVerifier || "",
  };

  // フローログ: トークン交換リクエスト
  addFlowStep({
    id: "step-3",
    type: "token_exchange",
    timestamp: new Date().toISOString(),
    title: "③ トークン交換リクエスト",
    description:
      "アプリがバックエンドからGoogleのトークンエンドポイントに認可コードを送信。クライアントシークレットも添える。",
    request: {
      method: "POST",
      url: GOOGLE_OAUTH_CONFIG.tokenEndpoint,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: {
        ...tokenRequestBody,
        code: `${code?.substring(0, 20)}...`,
        client_secret: "***hidden***",
      },
    },
    from: "app",
    to: "google",
  });

  // 実際にトークンエンドポイントを呼び出す
  const tokenResponse = await fetch(GOOGLE_OAUTH_CONFIG.tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(tokenRequestBody),
  });

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok) {
    addFlowStep({
      id: "step-4-error",
      type: "token_response",
      timestamp: new Date().toISOString(),
      title: "④ トークンレスポンス（エラー）",
      description: "トークン交換に失敗しました。",
      response: {
        status: tokenResponse.status,
        body: tokenData,
      },
      from: "google",
      to: "app",
    });
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_BASE_URL}/?error=token_exchange_failed`
    );
  }

  // トークンを保存
  setTokenData({
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token,
    id_token: tokenData.id_token,
  });

  // IDトークンをデコード（JWTのペイロード部分）
  let idTokenPayload = null;
  if (tokenData.id_token) {
    const parts = tokenData.id_token.split(".");
    if (parts.length === 3) {
      idTokenPayload = JSON.parse(
        Buffer.from(parts[1], "base64url").toString()
      );
    }
  }

  // フローログ: トークンレスポンス
  addFlowStep({
    id: "step-4",
    type: "token_response",
    timestamp: new Date().toISOString(),
    title: "④ トークンレスポンス",
    description:
      "Googleがアクセストークン、リフレッシュトークン、IDトークンを返却。",
    response: {
      status: 200,
      body: {
        access_token: `${tokenData.access_token?.substring(0, 20)}...`,
        refresh_token: tokenData.refresh_token
          ? `${tokenData.refresh_token.substring(0, 20)}...`
          : "(なし)",
        id_token: tokenData.id_token ? "(JWT - デコード結果は下記)" : "(なし)",
        id_token_decoded: idTokenPayload,
        token_type: tokenData.token_type,
        expires_in: tokenData.expires_in,
        scope: tokenData.scope,
      },
    },
    from: "google",
    to: "app",
  });

  // クッキーをクリアしてフロー画面にリダイレクト
  const redirectResponse = NextResponse.redirect(
    `${process.env.NEXT_PUBLIC_BASE_URL}/?authenticated=true`
  );
  redirectResponse.cookies.delete("oauth_state");
  redirectResponse.cookies.delete("code_verifier");

  return redirectResponse;
}
