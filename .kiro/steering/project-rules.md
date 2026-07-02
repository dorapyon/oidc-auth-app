# プロジェクト開発ルール

## 概要
OAuth 2.0 / OIDC の学習用可視化アプリ。NextAuth.jsは意図的に不使用。
フローを手動実装して各ステップを可視化することが目的。

## 技術スタック
- Next.js 16 (App Router) / TypeScript / Tailwind CSS 4
- ビルド: `npm run build` / 開発: `npm run dev`

## 設計方針
- OAuth/OIDCフローを手動実装して各ステップのHTTPリクエスト/レスポンスを可視化する
- 中間ページを挟んでパラメータをユーザーに見せてから次のステップに進む
- トークンはサーバーサイド（flow-store.ts の globalThis）に保存し、ブラウザには返さない
- フローの各ステップは addFlowStep() で記録し /api/auth/flow で取得する

## ファイル構成
- APIルート: `src/app/api/` 以下にリソースごと配置
- ページ: `src/app/` 以下に機能ごとのディレクトリ
- コンポーネント: `src/components/`（"use client" 必須）
- ライブラリ: `src/lib/` にビジネスロジック
- 型定義: `src/types/`

## コーディングルール
- useSearchParams() を使う場合は必ず Suspense で囲む
- FlowDiagram.tsx はタブ切り替え式。新しい解説はタブとして追加
- セキュリティ上、レスポンスにトークン全文を含めない（先頭20文字 + "..."）
- コンポーネントの日本語コメントでフローのステップを明記する

## 環境変数
- GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / NEXT_PUBLIC_BASE_URL
- リダイレクトURI: http://localhost:3000/callback

## 注意事項
- `prompt: "consent"` はデモ用設定（毎回同意画面を表示）。本番では外す
- flow-store.ts はインメモリ保存。サーバー再起動で消える（本番ではDB/Redis）
- /api/auth/callback は旧ルート。現在は /callback ページ + /api/auth/exchange を使用
