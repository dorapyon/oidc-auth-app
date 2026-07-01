// フローのステップ一覧 + トークン保存状況を返すAPI
import { NextResponse } from "next/server";
import { getFlowSteps, getTokenData } from "@/lib/flow-store";

export async function GET() {
  const steps = getFlowSteps();
  const tokenData = getTokenData();

  // トークンの保存状況（ブラウザには値自体を返さず、存在するかどうかだけ）
  const tokenStorage = {
    access_token: {
      exists: !!tokenData.access_token,
      location: "サーバーのメモリ",
      preview: tokenData.access_token
        ? `${tokenData.access_token.substring(0, 10)}...（残りはサーバー上にのみ存在）`
        : null,
      purpose: "Google Drive APIを呼ぶための鍵",
      lifetime: "約1時間",
      danger: "盗まれるとAPIアクセスし放題",
    },
    refresh_token: {
      exists: !!tokenData.refresh_token,
      location: "サーバーのメモリ（本番ではDB）",
      preview: tokenData.refresh_token
        ? `${tokenData.refresh_token.substring(0, 10)}...（残りはサーバー上にのみ存在）`
        : null,
      purpose: "アクセストークン期限切れ時に新しいものを取得",
      lifetime: "取り消されるまで有効（長期間）",
      danger: "盗まれると長期間アクセスし放題。最も重要",
    },
    id_token: {
      exists: !!tokenData.id_token,
      location: "サーバーで検証済み（情報だけ保持）",
      preview: tokenData.id_token
        ? "(JWT形式 - ヘッダー.ペイロード.署名)"
        : null,
      purpose: "ログインしたユーザーが誰かを証明する",
      lifetime: "通常数分〜1時間",
      danger: "ユーザー情報が含まれるが、API呼び出しには使えない",
    },
  };

  return NextResponse.json({
    steps,
    hasToken: !!tokenData.access_token,
    tokenStorage,
  });
}
