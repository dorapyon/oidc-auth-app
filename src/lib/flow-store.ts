// サーバーサイドでフローのステップを記録するストア（デモ用にインメモリ）
import { FlowStep } from "@/types/oauth";

// Note: 開発サーバーではモジュールがホットリロードされるので globalThis に保存
const globalForFlow = globalThis as unknown as {
  flowSteps: FlowStep[];
  tokenData: {
    access_token?: string;
    refresh_token?: string;
    id_token?: string;
  };
};

if (!globalForFlow.flowSteps) {
  globalForFlow.flowSteps = [];
}
if (!globalForFlow.tokenData) {
  globalForFlow.tokenData = {};
}

export function addFlowStep(step: FlowStep): void {
  globalForFlow.flowSteps.push(step);
}

export function getFlowSteps(): FlowStep[] {
  return globalForFlow.flowSteps;
}

export function clearFlowSteps(): void {
  globalForFlow.flowSteps = [];
  globalForFlow.tokenData = {};
}

export function setTokenData(data: { access_token?: string; refresh_token?: string; id_token?: string }): void {
  globalForFlow.tokenData = { ...globalForFlow.tokenData, ...data };
}

export function getTokenData() {
  return globalForFlow.tokenData;
}
