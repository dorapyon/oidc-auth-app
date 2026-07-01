// Google OAuth 2.0 / OIDC の設定

export const GOOGLE_OAUTH_CONFIG = {
  // 認可エンドポイント: ユーザーをここにリダイレクトして同意を得る
  authorizationEndpoint: "https://accounts.google.com/o/oauth2/v2/auth",

  // トークンエンドポイント: 認可コードをトークンに交換する
  tokenEndpoint: "https://oauth2.googleapis.com/token",

  // OIDC UserInfo エンドポイント: ユーザー情報を取得する
  userinfoEndpoint: "https://openidconnect.googleapis.com/v1/userinfo",

  // リダイレクトURI: Googleが認可コードを送り返す先
  // /callback ページに返すことで、ブラウザに認可コードが見えることを体感できる
  redirectUri: `${process.env.NEXT_PUBLIC_BASE_URL}/callback`,

  // スコープ: アプリがアクセスしたい範囲
  scopes: [
    "openid",                                    // OIDC: ユーザーの識別
    "email",                                     // OIDC: メールアドレス
    "profile",                                   // OIDC: プロフィール情報
    "https://www.googleapis.com/auth/drive.file", // Google Drive: アプリが作成したファイルへのアクセス
  ],
};
