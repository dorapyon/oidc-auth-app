// ステップ5: アクセストークンを使ってGoogle Drive APIに画像をアップロード
import { NextRequest, NextResponse } from "next/server";
import { addFlowStep, getTokenData } from "@/lib/flow-store";

export async function POST(request: NextRequest) {
  const tokenData = getTokenData();

  if (!tokenData.access_token) {
    return NextResponse.json(
      { error: "アクセストークンがありません。先にログインしてください。" },
      { status: 401 }
    );
  }

  // multipart/form-data からファイルを取得
  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json(
      { error: "ファイルが選択されていません。" },
      { status: 400 }
    );
  }

  // フローログ: API呼び出し
  addFlowStep({
    id: `step-5-${Date.now()}`,
    type: "api_call",
    timestamp: new Date().toISOString(),
    title: "⑤ Google Drive API 呼び出し",
    description: `アクセストークンをAuthorizationヘッダーに付けてGoogle Drive APIにファイル「${file.name}」をアップロード。`,
    request: {
      method: "POST",
      url: "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
      headers: {
        Authorization: `Bearer ${tokenData.access_token.substring(0, 20)}...`,
        "Content-Type": "multipart/related",
      },
      body: {
        file_name: file.name,
        file_size: `${(file.size / 1024).toFixed(1)} KB`,
        file_type: file.type,
      },
    },
    from: "app",
    to: "drive",
  });

  // Google Drive API にアップロード（multipart upload）
  const metadata = JSON.stringify({
    name: file.name,
    mimeType: file.type,
  });

  const fileBuffer = await file.arrayBuffer();

  // multipart/related リクエストを構築
  const boundary = "oauth_flow_demo_boundary";
  const body = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    metadata,
    `--${boundary}`,
    `Content-Type: ${file.type}`,
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(fileBuffer).toString("base64"),
    `--${boundary}--`,
  ].join("\r\n");

  const driveResponse = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  const driveResult = await driveResponse.json();

  // フローログ: APIレスポンス
  addFlowStep({
    id: `step-6-${Date.now()}`,
    type: "api_response",
    timestamp: new Date().toISOString(),
    title: driveResponse.ok
      ? "⑥ Google Drive API レスポンス（成功）"
      : "⑥ Google Drive API レスポンス（失敗）",
    description: driveResponse.ok
      ? `ファイル「${file.name}」のアップロードが完了しました。`
      : `アップロードに失敗しました: ${driveResult.error?.message || "不明なエラー"}`,
    response: {
      status: driveResponse.status,
      body: driveResult,
    },
    from: "drive",
    to: "app",
  });

  if (!driveResponse.ok) {
    return NextResponse.json(
      { error: driveResult.error?.message || "アップロードに失敗しました" },
      { status: driveResponse.status }
    );
  }

  return NextResponse.json({
    success: true,
    file: driveResult,
  });
}
