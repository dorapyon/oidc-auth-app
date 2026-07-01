"use client";

import { useState, useRef } from "react";

interface FileUploadProps {
  onUploadComplete: () => void;
}

export function FileUpload({ onUploadComplete }: FileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      setResult(null);
      // 画像プレビュー
      if (selected.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onloadend = () => setPreview(reader.result as string);
        reader.readAsDataURL(selected);
      } else {
        setPreview(null);
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/drive/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setResult(`✅ アップロード成功！ファイルID: ${data.file.id}`);
      } else {
        setResult(`❌ エラー: ${data.error}`);
      }
    } catch (error) {
      setResult(`❌ 通信エラー: ${error}`);
    } finally {
      setUploading(false);
      onUploadComplete();
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
      <h2 className="text-lg font-bold mb-4">📁 Google Drive に画像をアップロード</h2>
      <p className="text-sm text-gray-500 mb-4">
        取得したアクセストークンを使って、Google Drive APIにファイルをアップロードします。
      </p>

      <div className="space-y-4">
        {/* ファイル選択 */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 bg-gray-100 border border-gray-300 rounded-lg hover:bg-gray-200 transition text-sm"
          >
            🖼️ 画像を選択
          </button>
          {file && (
            <span className="ml-3 text-sm text-gray-600">
              {file.name} ({(file.size / 1024).toFixed(1)} KB)
            </span>
          )}
        </div>

        {/* プレビュー */}
        {preview && (
          <div className="border rounded p-2 inline-block">
            <img src={preview} alt="preview" className="max-h-32 rounded" />
          </div>
        )}

        {/* アップロードボタン */}
        <button
          onClick={handleUpload}
          disabled={!file || uploading}
          className={`px-6 py-2 rounded-lg font-medium text-white transition ${
            !file || uploading
              ? "bg-gray-300 cursor-not-allowed"
              : "bg-green-600 hover:bg-green-700"
          }`}
        >
          {uploading ? "⏳ アップロード中..." : "🚀 Google Drive にアップロード"}
        </button>

        {/* 結果 */}
        {result && (
          <div className={`p-3 rounded text-sm ${result.startsWith("✅") ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
            {result}
          </div>
        )}
      </div>
    </div>
  );
}
