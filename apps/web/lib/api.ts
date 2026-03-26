const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/backend-api";

function getScenarioHeader() {
  if (typeof window === "undefined") {
    return null;
  }

  const scenario = new URLSearchParams(window.location.search).get("scenario");
  return scenario?.trim() ? scenario.trim() : null;
}

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  message_type?: string;
  messageType?: string;
  content: Record<string, any>;
  created_at?: string;
  createdAt?: string;
};

export type ChatAction = {
  type: string;
  label: string;
  payload?: Record<string, unknown>;
};

export type ConversationSummary = {
  id: string;
  entry_source: string;
  title: string | null;
  summary: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export type ConversationListItem = {
  id: string;
  entry_source: string;
  title: string | null;
  preview: string;
  created_at: string;
  updated_at: string;
};

export type ReportPayload = {
  id: string;
  analysisTaskId: string;
  conversationId: string;
  leadConclusion?: string;
  judgment: string;
  keyReminder: string;
  nextStep: string;
  why: string[];
  positiveSignals: string[];
  riskSignals: string[];
  suggestedActions: string[];
  notSuggestedActions: string[];
  createdAt: string;
};

export type PrivacyInfoItem = {
  title: string;
  body: string;
};

export type PrivacyContent = {
  privacy: PrivacyInfoItem[];
  boundaries: string[];
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = init?.body instanceof FormData;
  const scenario = getScenarioHeader();
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(scenario ? { "x-bieji-scenario": scenario } : {}),
      ...(init?.headers ?? {})
    },
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json();
}

export async function sendCode(phone: string) {
  return request<{ success: boolean; message: string }>("/auth/send-code", {
    method: "POST",
    body: JSON.stringify({ phone })
  });
}

export async function login(phone: string, code: string) {
  return request<{
    token: string;
    user: {
      id: string;
      phone: string;
    };
  }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ phone, code })
  });
}

export async function createConversation(entrySource = "home_input") {
  return request<{ conversation: { id: string } }>("/conversations", {
    method: "POST",
    body: JSON.stringify({ entry_source: entrySource })
  });
}

export async function getLatestConversation() {
  return request<{ conversation: ConversationSummary | null }>("/conversations/recent/latest");
}

export async function listConversations() {
  return request<{ conversations: ConversationListItem[] }>("/conversations");
}

export async function getConversation(id: string) {
  return request<{ conversation: Record<string, unknown> }>(`/conversations/${id}`);
}

export async function getMessages(id: string) {
  return request<{ messages: ChatMessage[] }>(`/conversations/${id}/messages`);
}

export async function sendMessage(
  id: string,
  text: string,
  messageType: "text" | "quick_prompt" = "text"
) {
  return request<{
    user_message: ChatMessage;
    assistant_message: ChatMessage;
    actions?: ChatAction[];
  }>(`/conversations/${id}/messages`, {
    method: "POST",
    body: JSON.stringify({
      message_type: messageType,
      content: { text }
    })
  });
}

export async function deleteConversation(id: string) {
  return request<{ success: boolean; message: string }>(`/conversations/${id}`, {
    method: "DELETE"
  });
}

export async function createTextUpload(conversationId: string, rawText: string) {
  return request<{
    upload: {
      id: string;
      conversationId: string;
      uploadType: string;
      status: string;
      parsedText: string | null;
    };
  }>("/uploads/text", {
    method: "POST",
    body: JSON.stringify({
      conversation_id: conversationId,
      raw_text: rawText
    })
  });
}

export async function createImageUpload(conversationId: string, file: File) {
  const formData = new FormData();
  formData.append("conversation_id", conversationId);
  formData.append("file", file);

  return request<{
    upload: {
      id: string;
      conversationId: string;
      uploadType: string;
      status: string;
      fileUrl: string | null;
      parsedText: string | null;
      ocr?: {
        provider: string;
        confidence: number;
        needsReview: boolean;
      };
    };
  }>("/uploads/image", {
    method: "POST",
    body: formData
  });
}

export async function deleteUpload(id: string) {
  return request<{ success: boolean; message: string }>(`/uploads/${id}`, {
    method: "DELETE"
  });
}

export async function createAnalysis(conversationId: string, uploadId: string) {
  return request<{
    analysis_task: {
      id: string;
      status: string;
    };
  }>("/analysis", {
    method: "POST",
    body: JSON.stringify({
      conversation_id: conversationId,
      upload_id: uploadId,
      trigger_source: "user_upload"
    })
  });
}

export async function getAnalysisStatus(analysisId: string) {
  return request<{
    analysis_task: {
      id: string;
      status: "pending" | "processing" | "completed" | "failed";
      completedAt?: string | null;
      errorMessage?: string | null;
    };
  }>(`/analysis/${analysisId}/status`);
}

export async function getAnalysisSummary(analysisId: string) {
  return request<{
    summary_card: {
      report_id: string;
      judgment: string;
      key_reminder: string;
      next_step: string;
    } | null;
    followup_actions?: ChatAction[];
  }>(`/analysis/${analysisId}/summary`);
}

export async function getReport(reportId: string) {
  return request<{ report: ReportPayload }>(`/reports/${reportId}`);
}

export async function deleteReport(reportId: string) {
  return request<{ success: boolean; message: string }>(`/reports/${reportId}`, {
    method: "DELETE"
  });
}

export async function getPrivacyContent() {
  return request<PrivacyContent>("/privacy/content");
}

export async function clearAllConversations() {
  return request<{ success: boolean; message: string }>("/privacy/conversations", {
    method: "DELETE"
  });
}
