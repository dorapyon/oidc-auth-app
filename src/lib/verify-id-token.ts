// IDトークン（JWT）の署名検証
import crypto from "crypto";

// Googleの公開鍵を取得するエンドポイント
const GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs";

interface JWK {
  kty: string;
  alg: string;
  use: string;
  kid: string;
  n: string;
  e: string;
}

interface VerificationResult {
  valid: boolean;
  payload: Record<string, unknown> | null;
  steps: VerificationStep[];
}

export interface VerificationStep {
  name: string;
  description: string;
  result: "pass" | "fail";
  detail: string;
}

export async function verifyIdToken(
  idToken: string,
  expectedClientId: string
): Promise<VerificationResult> {
  const steps: VerificationStep[] = [];

  // Step 1: JWTの構造確認（3パートに分割できるか）
  const parts = idToken.split(".");
  if (parts.length !== 3) {
    steps.push({
      name: "JWT構造チェック",
      description: "JWTが ヘッダー.ペイロード.署名 の3パートに分割できるか",
      result: "fail",
      detail: `期待: 3パート、実際: ${parts.length}パート`,
    });
    return { valid: false, payload: null, steps };
  }

  steps.push({
    name: "JWT構造チェック",
    description: "JWTが ヘッダー.ペイロード.署名 の3パートに分割できるか",
    result: "pass",
    detail: "ヘッダー.ペイロード.署名 の3パートに正しく分割できた",
  });

  // Step 2: ヘッダーをデコードしてアルゴリズムとkidを取得
  const header = JSON.parse(Buffer.from(parts[0], "base64url").toString());
  steps.push({
    name: "ヘッダーデコード",
    description: "JWTヘッダーから署名アルゴリズムと鍵ID(kid)を取得",
    result: "pass",
    detail: `alg=${header.alg}, kid=${header.kid}`,
  });

  // Step 3: ペイロードをデコード
  const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
  steps.push({
    name: "ペイロードデコード",
    description: "JWTペイロードからユーザー情報を取得",
    result: "pass",
    detail: `iss=${payload.iss}, sub=${payload.sub}, email=${payload.email}`,
  });

  // Step 4: Googleの公開鍵を取得
  let googleKeys: JWK[];
  try {
    const certsResponse = await fetch(GOOGLE_CERTS_URL);
    const certsData = await certsResponse.json();
    googleKeys = certsData.keys;
    steps.push({
      name: "Google公開鍵を取得",
      description: `${GOOGLE_CERTS_URL} からGoogleの公開鍵セットを取得`,
      result: "pass",
      detail: `${googleKeys.length}個の公開鍵を取得。kid=${header.kid} に一致する鍵を探す`,
    });
  } catch {
    steps.push({
      name: "Google公開鍵を取得",
      description: `${GOOGLE_CERTS_URL} からGoogleの公開鍵セットを取得`,
      result: "fail",
      detail: "公開鍵の取得に失敗しました",
    });
    return { valid: false, payload, steps };
  }

  // Step 5: kidに一致する鍵を見つける
  const matchingKey = googleKeys.find((key) => key.kid === header.kid);
  if (!matchingKey) {
    steps.push({
      name: "署名検証用の鍵を特定",
      description: "JWTヘッダーのkidに一致するGoogleの公開鍵を特定",
      result: "fail",
      detail: `kid=${header.kid} に一致する鍵がGoogleの公開鍵セットに見つかりません`,
    });
    return { valid: false, payload, steps };
  }

  steps.push({
    name: "署名検証用の鍵を特定",
    description: "JWTヘッダーのkidに一致するGoogleの公開鍵を特定",
    result: "pass",
    detail: `kid=${header.kid} に一致する公開鍵を発見`,
  });

  // Step 6: 署名を検証
  try {
    const publicKey = crypto.createPublicKey({
      key: {
        kty: matchingKey.kty,
        n: matchingKey.n,
        e: matchingKey.e,
      },
      format: "jwk",
    });

    const signatureValid = crypto.verify(
      "sha256",
      Buffer.from(`${parts[0]}.${parts[1]}`),
      publicKey,
      Buffer.from(parts[2], "base64url")
    );

    if (!signatureValid) {
      steps.push({
        name: "署名検証",
        description: "Googleの公開鍵を使ってJWTの署名が正しいか検証",
        result: "fail",
        detail: "署名が一致しません。トークンが改ざんされている可能性があります",
      });
      return { valid: false, payload, steps };
    }

    steps.push({
      name: "署名検証",
      description: "Googleの公開鍵を使ってJWTの署名が正しいか検証",
      result: "pass",
      detail: "署名が正しい → このIDトークンは確かにGoogleが発行したもの",
    });
  } catch (e) {
    steps.push({
      name: "署名検証",
      description: "Googleの公開鍵を使ってJWTの署名が正しいか検証",
      result: "fail",
      detail: `署名検証中にエラー: ${e}`,
    });
    return { valid: false, payload, steps };
  }

  // Step 7: issuer（発行者）の確認
  const validIssuers = ["accounts.google.com", "https://accounts.google.com"];
  if (!validIssuers.includes(payload.iss)) {
    steps.push({
      name: "発行者(iss)確認",
      description: "IDトークンの発行者がGoogleであることを確認",
      result: "fail",
      detail: `期待: accounts.google.com、実際: ${payload.iss}`,
    });
    return { valid: false, payload, steps };
  }

  steps.push({
    name: "発行者(iss)確認",
    description: "IDトークンの発行者がGoogleであることを確認",
    result: "pass",
    detail: `iss=${payload.iss} → Googleが発行したことを確認`,
  });

  // Step 8: audience（対象アプリ）の確認
  if (payload.aud !== expectedClientId) {
    steps.push({
      name: "対象(aud)確認",
      description: "IDトークンが自分のアプリ向けに発行されたものか確認",
      result: "fail",
      detail: `期待: ${expectedClientId}、実際: ${payload.aud}。他のアプリ向けのトークンを使い回されている可能性`,
    });
    return { valid: false, payload, steps };
  }

  steps.push({
    name: "対象(aud)確認",
    description: "IDトークンが自分のアプリ向けに発行されたものか確認",
    result: "pass",
    detail: `aud=${payload.aud} → 自分のアプリ向けのトークンであることを確認`,
  });

  // Step 9: 有効期限の確認
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp < now) {
    steps.push({
      name: "有効期限(exp)確認",
      description: "IDトークンが期限切れでないことを確認",
      result: "fail",
      detail: `期限: ${new Date(payload.exp * 1000).toISOString()}、現在: ${new Date(now * 1000).toISOString()} → 期限切れ`,
    });
    return { valid: false, payload, steps };
  }

  steps.push({
    name: "有効期限(exp)確認",
    description: "IDトークンが期限切れでないことを確認",
    result: "pass",
    detail: `期限: ${new Date(payload.exp * 1000).toISOString()} → まだ有効`,
  });

  return { valid: true, payload, steps };
}
