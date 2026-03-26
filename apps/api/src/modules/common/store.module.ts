import { Global, Injectable, Module } from "@nestjs/common";

export interface UserRecord {
  id: string;
  phone: string;
  createdAt: string;
}

export interface ConversationRecord {
  id: string;
  userId: string;
  entrySource: string;
  title: string | null;
  summary: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  messageType: "text" | "quick_prompt" | "suggestion" | "summary_card";
  content: Record<string, unknown>;
  createdAt: string;
}

export interface UploadRecord {
  id: string;
  conversationId: string;
  userId: string;
  uploadType: "text" | "image";
  rawText: string | null;
  fileUrl: string | null;
  parsedText: string | null;
  status: "uploaded" | "parsed" | "failed";
  createdAt: string;
}

export interface AnalysisTaskRecord {
  id: string;
  conversationId: string;
  uploadId: string | null;
  triggerSource: "user_upload" | "ai_suggest" | "direct_request";
  status: "pending" | "processing" | "completed" | "failed";
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface ReportRecord {
  id: string;
  analysisTaskId: string;
  conversationId: string;
  summary: {
    judgment: string;
    keyReminder: string;
    nextStep: string;
  };
  report: {
    judgment: string;
    keyReminder: string;
    nextStep: string;
    why: string[];
    positiveSignals: string[];
    riskSignals: string[];
    suggestedActions: string[];
    notSuggestedActions: string[];
  };
  createdAt: string;
}

@Injectable()
export class InMemoryStore {
  users = new Map<string, UserRecord>();
  usersByPhone = new Map<string, UserRecord>();
  conversations = new Map<string, ConversationRecord>();
  messages = new Map<string, MessageRecord[]>();
  uploads = new Map<string, UploadRecord>();
  analysisTasks = new Map<string, AnalysisTaskRecord>();
  reports = new Map<string, ReportRecord>();
}

@Global()
@Module({
  providers: [InMemoryStore],
  exports: [InMemoryStore]
})
export class CommonStoreModule {}
