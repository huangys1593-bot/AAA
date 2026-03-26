export type MessageRole = "user" | "assistant" | "system";

export type MessageType = "text" | "quick_prompt" | "suggestion" | "summary_card";

export interface MessagePayload {
  text?: string;
  judgment?: string;
  keyReminder?: string;
  nextStep?: string;
  reportId?: string;
}
