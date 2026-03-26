"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  createAnalysis,
  createImageUpload,
  createTextUpload,
  getMessages,
  sendMessage,
  type ChatAction,
  type ChatMessage
} from "../../../lib/api";

const WELCOME_MESSAGE = "我在。你可以慢慢说，我会先帮你把现在的情况理清楚。";
const PENDING_PROMPT_KEY = "bieji:pending-prompt";

export default function ChatPage() {
  const params = useParams<{ conversationId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryPrompt = searchParams?.get("prompt") ?? null;
  const draft = searchParams?.get("draft") ?? null;
  const draftMode = searchParams?.get("draftMode") ?? null;
  const scenario = searchParams?.get("scenario") ?? null;
  const conversationId = params?.conversationId ?? "";
  const promptHandled = useRef(false);
  const draftHandled = useRef(false);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [quickActions, setQuickActions] = useState<ChatAction[]>([]);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [ocrDraft, setOcrDraft] = useState("");
  const [ocrDraftOpen, setOcrDraftOpen] = useState(false);
  const [ocrDraftCount, setOcrDraftCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const withScenario = (path: string) => {
    if (!scenario) return path;
    const separator = path.includes("?") ? "&" : "?";
    return `${path}${separator}scenario=${encodeURIComponent(scenario)}`;
  };

  useEffect(() => {
    let mounted = true;

    async function loadConversation() {
      setIsLoading(true);
      setError(null);
      try {
        const result = await getMessages(conversationId);
        if (!mounted) return;
        setMessages(result.messages);
      } catch {
        if (!mounted) return;
        setError("聊天加载失败，请稍后再试。");
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    void loadConversation();

    return () => {
      mounted = false;
    };
  }, [conversationId]);

  useEffect(() => {
    if (!draft || draftHandled.current) {
      return;
    }

    draftHandled.current = true;
    setInputValue(draft);
    if (draftMode === "review-message") {
      setDraftNotice("我先帮你看看这句话，必要的话也可以继续改一改再发。");
    }

    window.setTimeout(() => {
      textInputRef.current?.focus();
    }, 0);

    router.replace(withScenario(`/chat/${conversationId}`));
  }, [conversationId, draft, draftMode, router]);

  useEffect(() => {
    if (isLoading || promptHandled.current) {
      return;
    }

    const storedPrompt = typeof window !== "undefined" ? window.sessionStorage.getItem(PENDING_PROMPT_KEY) : null;
    const nextPrompt = queryPrompt || storedPrompt;

    if (!nextPrompt) {
      return;
    }

    promptHandled.current = true;
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(PENDING_PROMPT_KEY);
    }

    void handleSend(nextPrompt, "quick_prompt", Boolean(queryPrompt));
  }, [queryPrompt, isLoading]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const scrollToLatest = () => {
      const target = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight,
        document.documentElement.offsetHeight,
        document.body.offsetHeight
      );
      window.scrollTo({ top: target, behavior: "auto" });
    };

    const frameOne = window.requestAnimationFrame(() => {
      const frameTwo = window.requestAnimationFrame(scrollToLatest);
      window.setTimeout(scrollToLatest, 80);
      return () => window.cancelAnimationFrame(frameTwo);
    });

    return () => {
      window.cancelAnimationFrame(frameOne);
    };
  }, [draftNotice, isLoading, messages.length, quickActions.length]);

  const canSend = useMemo(() => inputValue.trim().length > 0 && !isSending, [inputValue, isSending]);
  async function handleSend(text: string, type: "text" | "quick_prompt" = "text", replacePromptUrl = false) {
    const safeText = text.trim();
    if (!safeText) return;

    setIsSending(true);
    setError(null);
    setDraftNotice(null);
    setUploadNotice(null);

    try {
      const result = await sendMessage(conversationId, safeText, type);
      setMessages((prev) => [...prev, result.user_message, result.assistant_message]);
      setQuickActions(result.actions ?? []);
      setInputValue("");
      if (replacePromptUrl) {
        router.replace(withScenario(`/chat/${conversationId}`));
      }
    } catch {
      setError("发送失败，请稍后再试。");
    } finally {
      setIsSending(false);
    }
  }

  async function handleImageSelected(files: FileList | File[] | null) {
    const selectedFiles = Array.from(files ?? []).filter(Boolean);
    if (selectedFiles.length === 0) return;

    setIsAnalyzing(true);
    setError(null);
    setUploadNotice(
      selectedFiles.length > 1
        ? `正在整理 ${selectedFiles.length} 张聊天截图...`
        : "正在整理聊天截图..."
    );

    try {
      const uploadResults = [];
      for (const file of selectedFiles) {
        uploadResults.push(await createImageUpload(conversationId, file));
      }

      const mergedParsedText = uploadResults
        .map((result, index) => {
          const parsedText = result.upload.parsedText?.trim();
          if (!parsedText) return "";
          const label = selectedFiles.length > 1 ? `【聊天截图${index + 1}】` : "【聊天截图】";
          return `${label}\n${parsedText}`;
        })
        .filter(Boolean)
        .join("\n\n");

      setOcrDraft(
        mergedParsedText || "未能从聊天截图中识别出清晰文本。你可以手动补充或整理成更清楚的聊天内容后，再开始分析。"
      );
      setOcrDraftCount(selectedFiles.length);
      setOcrDraftOpen(true);
      setUploadNotice(null);
      setIsAnalyzing(false);
    } catch {
      setError("上传聊天记录失败，请重新选择截图再试。");
      setUploadNotice(null);
      setIsAnalyzing(false);
    }
  }

  async function handleConfirmOcrDraft() {
    const content = ocrDraft.trim();
    if (!content) {
      setError("请先补充聊天内容，再开始分析。");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setUploadNotice("正在根据你确认后的聊天内容生成分析...");

    try {
      const mergedUpload = await createTextUpload(conversationId, content);
      const analysisResult = await createAnalysis(conversationId, mergedUpload.upload.id);
      setOcrDraftOpen(false);
      setOcrDraft("");
      setOcrDraftCount(0);
      router.push(withScenario(`/chat/${conversationId}/processing/${analysisResult.analysis_task.id}`));
    } catch {
      setError("开始分析失败，请稍后再试。");
      setIsAnalyzing(false);
      setUploadNotice(null);
    }
  }

  function openScreenshotPicker() {
    if (isAnalyzing) return;
    imageInputRef.current?.click();
  }

  return (
    <main style={styles.shell}>
      <div style={styles.bgTopGlow} aria-hidden="true" />
      <div style={styles.bgBottomShape} aria-hidden="true" />
      <div style={styles.bgBottomGlow} aria-hidden="true" />

      <header style={styles.header}>
        <button style={styles.headerButton} onClick={() => router.push(withScenario("/"))}>←</button>
        <strong>别急</strong>
        <button style={styles.headerButton} onClick={() => router.push(withScenario("/privacy"))}>⚙</button>
      </header>

      <section style={styles.messages}>
        {isLoading ? <div style={styles.loading}>正在加载聊天记录...</div> : null}

        {!isLoading ? (
          <div style={styles.messageGroup}>
            <div style={styles.timePill}>今天</div>
            <div style={styles.assistantBubble}>{WELCOME_MESSAGE}</div>
          </div>
        ) : null}

        {draftNotice ? (
          <div style={styles.messageGroup}>
            <div style={styles.assistantBubble}>{draftNotice}</div>
          </div>
        ) : null}

        {messages.map((message, index) => {
          const previousMessage = index > 0 ? messages[index - 1] : null;
          const currentType = message.messageType ?? message.message_type;
          const showTime = shouldShowTimestamp(previousMessage, message, index === 0);

          return (
            <div key={message.id} style={styles.messageGroup}>
              {showTime ? <div style={styles.timePill}>{formatTimestamp(message.created_at)}</div> : null}
              {currentType === "summary_card" ? (
                <section style={styles.summaryCard}>
                  <div style={styles.summaryBlock}>
                    <span style={styles.summaryKey}>当前判断</span>
                    <strong style={styles.summaryTitle}>{String(message.content?.judgment ?? "")}</strong>
                  </div>
                  <div style={styles.summaryBlock}>
                    <span style={styles.summaryKey}>最重要提醒</span>
                    <p style={styles.summaryText}>{String(message.content?.key_reminder ?? "")}</p>
                  </div>
                  <div style={styles.summaryBlock}>
                    <span style={styles.summaryKey}>当前更建议</span>
                    <p style={styles.summaryText}>{String(message.content?.next_step ?? "")}</p>
                  </div>
                  <button
                    style={styles.summaryButton}
                    onClick={() =>
                      router.push(withScenario(`/report/${String(message.content?.report_id ?? "")}?conversationId=${conversationId}`))
                    }
                  >
                    查看完整报告
                  </button>
                </section>
              ) : (
                <div style={message.role === "user" ? styles.userBubble : styles.assistantBubble}>{String(message.content?.text ?? "")}</div>
              )}
            </div>
          );
        })}
      </section>

      {error ? <p style={styles.errorText}>{error}</p> : null}
      {uploadNotice ? <p style={styles.noticeText}>{uploadNotice}</p> : null}

      {ocrDraftOpen ? (
        <section style={styles.ocrReviewCard}>
          <div style={styles.ocrReviewHeader}>
            <div style={styles.ocrReviewTitleGroup}>
              <strong style={styles.ocrReviewTitle}>先确认一下识别内容</strong>
              <span style={styles.ocrReviewDesc}>
                {ocrDraftCount > 1
                  ? `我先整理了 ${ocrDraftCount} 张截图里的聊天内容。你可以改一改，再开始分析。`
                  : "我先整理了一版聊天内容。你可以改一改，再开始分析。"}
              </span>
            </div>
            <button
              style={styles.ocrReviewClose}
              onClick={() => {
                setOcrDraftOpen(false);
                setOcrDraft("");
                setOcrDraftCount(0);
                setUploadNotice(null);
              }}
            >
              稍后再说
            </button>
          </div>

          <textarea
            style={styles.ocrReviewTextarea}
            value={ocrDraft}
            onChange={(event) => setOcrDraft(event.target.value)}
            placeholder="识别出的聊天内容会先放在这里，你可以删掉背景字、补充漏掉的话，再开始分析。"
          />

          <div style={styles.ocrReviewTips}>
            <span>建议只保留聊天气泡里的真实内容。</span>
            <span>如果“用户 / 对方”标反了，也可以直接改。</span>
          </div>

          <button style={styles.ocrReviewConfirm} onClick={() => void handleConfirmOcrDraft()} disabled={isAnalyzing}>
            开始分析
          </button>
        </section>
      ) : null}

      <button style={styles.uploadShortcut} onClick={openScreenshotPicker} disabled={isAnalyzing}>
        上传聊天记录
      </button>

      <footer style={styles.inputBar}>
        <button style={styles.iconButton} onClick={openScreenshotPicker} disabled={isAnalyzing}>+</button>
        <input
          ref={textInputRef}
          style={styles.input}
          placeholder={isAnalyzing ? "正在整理聊天截图..." : "继续和我说说..."}
          value={inputValue}
          onChange={(event) => setInputValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && canSend) {
              void handleSend(inputValue);
            }
          }}
        />
        <button style={styles.sendButton} disabled={!canSend} onClick={() => void handleSend(inputValue)} aria-label="发送">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 19L20 12L4 5L7 12L4 19Z" fill="currentColor" />
          </svg>
        </button>
      </footer>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: "none" }}
        onChange={(event) => {
          const files = event.target.files ? Array.from(event.target.files) : [];
          event.currentTarget.value = "";
          void handleImageSelected(files);
        }}
      />
    </main>
  );
}

function shouldShowTimestamp(previousMessage: ChatMessage | null, currentMessage: ChatMessage, isFirstMessage: boolean) {
  if (!currentMessage.created_at) return false;
  if (isFirstMessage) return false;
  if (!previousMessage?.created_at) return true;

  const previous = new Date(previousMessage.created_at).getTime();
  const current = new Date(currentMessage.created_at).getTime();
  if (Number.isNaN(previous) || Number.isNaN(current)) return false;

  return current - previous >= 5 * 60 * 1000;
}

function formatTimestamp(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });

  if (isToday) return `今天 ${time}`;

  const day = date.toLocaleDateString("zh-CN", {
    month: "numeric",
    day: "numeric"
  });

  return `${day} ${time}`;
}

const styles: Record<string, CSSProperties> = {
  shell: {
    position: "relative",
    overflow: "hidden",
    maxWidth: 440,
    margin: "0 auto",
    minHeight: "100dvh",
    padding: "18px 18px 22px",
    display: "flex",
    flexDirection: "column"
  },
  bgTopGlow: {
    position: "absolute",
    top: -16,
    left: -52,
    width: 300,
    height: 180,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(223,234,244,0.58) 0%, rgba(223,234,244,0.14) 48%, rgba(223,234,244,0) 78%)",
    pointerEvents: "none",
    zIndex: 0
  },
  bgBottomShape: {
    position: "absolute",
    right: -118,
    bottom: -10,
    width: 220,
    height: 170,
    borderRadius: "46% 0 0 0",
    background: "linear-gradient(180deg, rgba(214,228,240,0.42) 0%, rgba(214,228,240,0.14) 100%)",
    pointerEvents: "none",
    zIndex: 0
  },
  bgBottomGlow: {
    position: "absolute",
    right: -68,
    bottom: 26,
    width: 220,
    height: 130,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(219,233,244,0.34) 0%, rgba(219,233,244,0.08) 54%, rgba(219,233,244,0) 80%)",
    pointerEvents: "none",
    zIndex: 0
  },
  header: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "4px 0 14px",
    fontSize: 17,
    animation: "fadeUpSoft 220ms var(--ease-out-soft)"
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    border: "1px solid rgba(255,255,255,0.66)",
    background: "rgba(255,255,255,0.82)",
    fontSize: 18,
    color: "#6f8092",
    cursor: "pointer",
    boxShadow: "0 8px 22px rgba(31, 41, 55, 0.06)"
  },
  messages: {
    position: "relative",
    zIndex: 1,
    marginTop: 12,
    display: "grid",
    gap: 18,
    flex: 1,
    alignContent: "start"
  },
  loading: {
    color: "#7b8794"
  },
  messageGroup: {
    display: "grid",
    gap: 12,
    animation: "bubbleIn 260ms var(--ease-out-soft)"
  },
  timePill: {
    justifySelf: "center",
    background: "rgba(255,255,255,0.92)",
    borderRadius: 999,
    padding: "8px 14px",
    color: "#a0acb8",
    fontSize: 12.5,
    lineHeight: 1,
    border: "1px solid var(--border)"
  },
  userBubble: {
    justifySelf: "end",
    maxWidth: "78%",
    background: "#8195a8",
    color: "#fff",
    borderRadius: 26,
    padding: "16px 20px",
    lineHeight: "28px",
    fontSize: 16,
    boxShadow: "0 14px 30px rgba(127, 147, 167, 0.14)",
    animation: "bubbleIn 260ms var(--ease-out-soft)"
  },
  assistantBubble: {
    maxWidth: "84%",
    background: "rgba(255,255,255,0.92)",
    borderRadius: 28,
    padding: "18px 22px",
    lineHeight: "29px",
    fontSize: 16,
    boxShadow: "var(--shadow)",
    border: "1px solid var(--border)",
    animation: "bubbleIn 260ms var(--ease-out-soft)"
  },
  errorText: {
    color: "#b94a48",
    margin: "0 0 8px"
  },
  noticeText: {
    color: "#728192",
    margin: "0 0 8px",
    fontSize: 14
  },
  ocrReviewCard: {
    background: "rgba(255,255,255,0.94)",
    borderRadius: 24,
    border: "1px solid var(--border)",
    boxShadow: "var(--shadow)",
    padding: 18,
    display: "grid",
    gap: 14,
    marginBottom: 12,
    animation: "cardRise 280ms var(--ease-spring)"
  },
  ocrReviewHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12
  },
  ocrReviewTitleGroup: {
    display: "grid",
    gap: 6
  },
  ocrReviewTitle: {
    fontSize: 16,
    lineHeight: "24px"
  },
  ocrReviewDesc: {
    color: "#728192",
    fontSize: 13,
    lineHeight: "20px"
  },
  ocrReviewClose: {
    border: "none",
    background: "transparent",
    color: "#8392a4",
    cursor: "pointer",
    fontSize: 13,
    padding: 0
  },
  ocrReviewTextarea: {
    width: "100%",
    minHeight: 220,
    borderRadius: 18,
    border: "1px solid var(--border)",
    background: "rgba(249,251,253,0.92)",
    padding: "14px 16px",
    resize: "vertical",
    lineHeight: "24px",
    fontSize: 14,
    color: "#314252"
  },
  ocrReviewTips: {
    display: "grid",
    gap: 6,
    color: "#8392a4",
    fontSize: 12,
    lineHeight: "18px"
  },
  ocrReviewConfirm: {
    border: "none",
    borderRadius: 18,
    background: "var(--primary)",
    color: "#fff",
    padding: "13px 16px",
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer"
  },
  uploadShortcut: {
    position: "relative",
    zIndex: 1,
    alignSelf: "flex-start",
    marginBottom: 12,
    border: "1px solid var(--border)",
    background: "rgba(255,255,255,0.92)",
    borderRadius: 999,
    padding: "10px 16px",
    color: "#728192",
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    boxShadow: "0 6px 20px rgba(31, 41, 55, 0.04)",
    animation: "fadeUpSoft 220ms var(--ease-out-soft)"
  },
  summaryCard: {
    background: "rgba(255,255,255,0.94)",
    borderRadius: 30,
    border: "1px solid var(--border)",
    boxShadow: "var(--shadow)",
    padding: 22,
    display: "grid",
    gap: 12,
    animation: "cardRise 300ms var(--ease-spring)"
  },
  summaryBlock: {
    display: "grid",
    gap: 8
  },
  summaryKey: {
    color: "#a2adba",
    fontSize: 12.5,
    fontWeight: 600
  },
  summaryTitle: {
    fontSize: 20,
    lineHeight: "32px",
    fontWeight: 700,
    wordBreak: "break-word",
    overflowWrap: "anywhere"
  },
  summaryText: {
    margin: 0,
    fontSize: 16,
    lineHeight: "28px",
    fontWeight: 500,
    wordBreak: "break-word",
    overflowWrap: "anywhere"
  },
  summaryButton: {
    border: "none",
    borderRadius: 22,
    background: "var(--primary)",
    color: "#fff",
    padding: "14px 18px",
    cursor: "pointer"
  },
  inputBar: {
    position: "relative",
    zIndex: 1,
    display: "grid",
    gridTemplateColumns: "48px 1fr 48px",
    gap: 10,
    alignItems: "center",
    marginTop: "auto",
    animation: "fadeUpSoft 260ms var(--ease-out-soft)"
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    border: "1px solid var(--border)",
    background: "rgba(255,255,255,0.92)",
    cursor: "pointer",
    color: "#728192",
    boxShadow: "0 12px 28px rgba(31, 41, 55, 0.06)"
  },
  input: {
    width: "100%",
    borderRadius: 24,
    border: "1px solid var(--border)",
    background: "rgba(255,255,255,0.92)",
    padding: "14px 18px",
    fontSize: 15,
    lineHeight: "24px",
    boxShadow: "0 12px 28px rgba(31, 41, 55, 0.06)"
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    border: "none",
    background: "#4f6071",
    color: "#fff",
    cursor: "pointer",
    opacity: 1,
    display: "grid",
    placeItems: "center",
    boxShadow: "0 14px 28px rgba(79, 96, 113, 0.16)"
  }
};
