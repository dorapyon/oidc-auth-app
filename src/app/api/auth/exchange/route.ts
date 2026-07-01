// トークン交換API: コールバックページから呼ばれる
// ブラウザから認可コードを受け取り、サーバー側でGoogleとトークン交換を行う
import { NextRequest, NextResponse } from "next/server";
import { GOOGLE_OAUTH_CONFIG } from "@/lib/oauth-config";
import { addFlowStep, setTokenData } from "@/lib/flow-store";
import { verifyIdToken } from "@/lib/verify-id-token";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  if (!code || !state) {
    return NextResponse.json({ success: false, error: "missing_params" });
  }

  // state の検証（CSRF対策）
  const savedState = request.cookies.get("oauth_state")?.value;
  if (state !== savedState) {
    return NextResponse.json({ success: false, error: "state_mismatch" });
  }

  // code_verifier を取得（PKCE）
  const codeVerifier = request.cookies.get("code_verifier")?.value;

  // フローログ: コールバック受信（ブラウザ経由であることを明記）
  addFlowStep({
    id: "step-2",
    type: "callback",
    timestamp: new Date().toISOString(),
    title: "② 認可コード到着（ブラウザ経由）",
    description:
      "Googleが302リダイレクトで返した認可コードが、ブラウザのURL経由でアプリに届きました。" +
      "ブラウザのアドレスバーに ?code=xxx が表示されていた瞬間です。",
    request: {
      method: "GET",
      url: `${GOOGLE_OAUTH_CONFIG.redirectUri}?code=...&state=...`,
      headers: {},
      body: {
        "経路": "Google → ブラウザ(302リダイレクト) → アプリ",
        "ブラウザに見えていた情報": `code=${code.substring(0, 20)}...`,
        "state": state,
      },
    },
    from: "google",
    to: "app",
  });

  // トークン交換リクエスト
  const tokenRequestBody = {
    code: code,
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
    title: "③ トークン交換（サーバー→Google 直接通信）",
    description:
      "ここからはブラウザを介さず、サーバーがGoogleのトークンエンドポイントに直接通信します。" +
      "client_secretはサーバー上にあり、ブラウザには一切見えません。",
    request: {
      method: "POST",
      url: GOOGLE_OAUTH_CONFIG.tokenEndpoint,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: {
        code: `${code.substring(0, 20)}...`,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: "***サーバーにしかない秘密の値***",
        redirect_uri: GOOGLE_OAUTH_CONFIG.redirectUri,
        grant_type: "authorization_code",
        code_verifier: codeVerifier ? `${codeVerifier.substring(0, 20)}...` : "(なし)",
        "⚠️ 注意": "この通信はサーバー↔Google間で直接行われ、ブラウザは関与しません",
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
    return NextResponse.json({ success: false, error: tokenData.error || "token_exchange_failed" });
  }

  // トークンを保存
  setTokenData({
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token,
    id_token: tokenData.id_token,
  });

  // IDトークンをデコード（表示用）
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
    title: "④ トークンレスポンス（サーバーが受信）",
    description:
      "Googleがアクセストークン等をサーバーに直接返却。" +
      "このトークンはブラウザには一切送信されません。サーバー上で安全に保管されます。",
    response: {
      status: 200,
      body: {
        access_token: `${tokenData.access_token?.substring(0, 20)}...`,
        refresh_token: tokenData.refresh_token
          ? `${tokenData.refresh_token.substring(0, 20)}...`
          : "(なし)",
        id_token: tokenData.id_token ? "(JWT形式 - 次のステップで検証)" : "(なし)",
        id_token_decoded: idTokenPayload,
        token_type: tokenData.token_type,
        expires_in: tokenData.expires_in,
        scope: tokenData.scope,
        "⚠️ 注意": "これらの値はサーバー上にのみ存在し、ブラウザには送信されていません",
      },
    },
    from: "google",
    to: "app",
  });

  // ===== ステップ5: IDトークンの署名検証 =====
  if (tokenData.id_token) {
    const verificationResult = await verifyIdToken(
      tokenData.id_token,
      process.env.GOOGLE_CLIENT_ID!
    );

    // 検証ステップをフローログに記録
    const verificationDetails = verificationResult.steps.map((step) => ({
      [`${step.result === "pass" ? "✅" : "❌"} ${step.name}`]: step.detail,
    }));

    addFlowStep({
      id: "step-5-verify",
      type: "token_response",
      timestamp: new Date().toISOString(),
      title: verificationResult.valid
        ? "⑤ IDトークン署名検証（成功 ✅）"
        : "⑤ IDトークン署名検証（失敗 ❌）",
      description: verificationResult.valid
        ? "IDトークンの署名をGoogleの公開鍵で検証し、発行者・対象・有効期限を確認しました。" +
          "このトークンは確かにGoogleが発行した改ざんされていないものです。"
        : "IDトークンの検証に失敗しました。トークンが改ざんされているか、期限切れの可能性があります。",
      response: {
        status: verificationResult.valid ? 200 : 401,
        body: {
          "検証結果": verificationResult.valid ? "✅ 有効" : "❌ 無効",
          "検証ステップ": verificationDetails,
          "検証フロー解説": {
            "1": "JWTを ヘッダー.ペイロード.署名 に分割",
            "2": "ヘッダーからalg(署名アルゴリズム)とkid(鍵ID)を取得",
            "3": "https://www.googleapis.com/oauth2/v3/certs からGoogleの公開鍵を取得",
            "4": "kidに一致する公開鍵を特定",
            "5": "公開鍵で署名を検証 → 改ざんされていないことを確認",
            "6": "iss(発行者)がaccounts.google.comであることを確認",
            "7": "aud(対象)が自分のclient_idであることを確認",
            "8": "exp(有効期限)が過ぎていないことを確認",
          },
          "確認済みユーザー情報": verificationResult.valid ? {
            email: verificationResult.payload?.email,
            name: verificationResult.payload?.name,
            picture: verificationResult.payload?.picture,
          } : null,
        },
      },
      from: "app",
      to: "app",
    });
  }

  // クッキーをクリア
  const response = NextResponse.json({ success: true });
  response.cookies.delete("oauth_state");
  response.cookies.delete("code_verifier");

  return response;
}
