import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OAuth/OIDC フロー可視化デモ",
  description: "OAuth 2.0 / OIDC の認証フローを可視化してGoogle Driveに画像をアップロード",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="antialiased">{children}</body>
    </html>
  );
}
