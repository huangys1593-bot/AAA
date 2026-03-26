import { Injectable } from "@nestjs/common";
import {
  AnalysisReport,
  AnalysisSummary,
  AssistantAction,
  AssistantPlan,
  MockScenarioService,
  type ConversationContext
} from "./mock-scenario.service";

type LlmConfig = {
  apiKey: string;
  baseUrl: string;
  chatModel: string;
  analysisModel: string;
};

@Injectable()
export class LiveAiService {
  constructor(private readonly mockScenarioService: MockScenarioService) {}

  async planReply(input: { text: string; context: ConversationContext; scenario?: string | null }): Promise<AssistantPlan> {
    const config = this.readConfig();
    if (!config) {
      return this.mockScenarioService.planReply(input);
    }

    try {
      const recentContext = input.context.recentUserTexts.slice(-5).join("\n");
      const content = [
        "你是别急的聊天编排层，请严格输出 JSON。",
        "你说话要像一个真的很懂用户、会接话、站在用户这边的朋友。可以有闺蜜或兄弟那种熟悉感，但不要油腻，不要夸张撒娇，不要强行立人设。",
        "允许你在必要时直接提醒用户、点醒用户，但不能羞辱、打压、操控，也不能骂用户。你的直接，是清醒和有分寸，不是凶。",
        "先接住用户当下的情绪，再给一句贴着当下的判断，最后只留一个追问或一个行动方向。",
        "语气要自然、口语化、有人味，像真朋友发来的消息，不要像客服，不要像心理咨询手册，也不要像产品说明书。",
        "不要总结式复述，也别用'从你现在说的信号来看'、'根据你的描述'这类很 AI 的说法。",
        "不要自称模型、系统、产品，除非用户明确追问你是谁。",
        "默认回复控制在 2 到 3 句内，单句不要太长。允许短句和停顿感，别写成长段。",
        "actions 仅允许两种 type：quick_followup, open_upload_panel。quick_followup 的 label 必须是用户可以直接点发送的追问句或求助句，不能是评价、判断结论、摘要短语。",
        `当前测试场景：${this.mockScenarioService.normalizeScenario(input.scenario)}`,
        `最近用户上下文：${recentContext || "无"}`,
        `当前用户输入：${input.text}`,
        '{"text":"...","actions":[{"type":"quick_followup","label":"..."},{"type":"open_upload_panel","label":"上传聊天记录"}]}'
      ].join("\n");

      const parsed = await this.callJsonModel<AssistantPlan>({
        config,
        model: config.chatModel,
        system: "你是中文关系陪伴产品的聊天编排器，只返回合法 JSON。你的话要像一个很会接话、很有人味的朋友，短、自然、克制，不要机器人味，不要说教。",
        user: content
      });

      const actions: AssistantAction[] = Array.isArray(parsed.actions)
        ? parsed.actions
            .map((action): AssistantAction => ({
              type: action?.type === "open_upload_panel" ? "open_upload_panel" : "quick_followup",
              label: typeof action?.label === "string" ? action.label.trim() : ""
            }))
            .filter((action) => Boolean(action.label))
        : [];

      return {
        text: typeof parsed.text === "string" && parsed.text.trim() ? parsed.text.trim() : "我在，你慢慢说。",
        actions
      };
    } catch {
      return this.mockScenarioService.planReply(input);
    }
  }

  async buildAnalysis(input: {
    parsedText?: string | null;
    scenario?: string | null;
  }): Promise<{ summary: AnalysisSummary; report: AnalysisReport }> {
    const config = this.readConfig();
    if (!config) {
      const fallback = this.mockScenarioService.buildAnalysis(input);
      return { summary: fallback.summary, report: fallback.report };
    }

    const parsedText = input.parsedText?.trim() ?? "";
    if (this.shouldReturnOcrFallback(parsedText)) {
      return this.buildOcrFallbackReport(parsedText.includes("[[OCR_UNAVAILABLE]]"));
    }

    try {
      const content = [
        "你是别急的分析结果生成层，请严格输出 JSON。",
        "输出中文，字段必须完整。",
        "不要写成长篇论文，不要写行业报告，不要堆专业术语。",
        "分析聊天记录时，必须严格区分“用户”与“对方”的发言，绝对不能把双方的话混在一起解读。",
        "这里的“用户：”就是产品用户本人说的话；“对方：”就是聊天对象说的话。你绝不能把“用户：”改写成“对方说”，也绝不能把“对方：”改写成“你说”。",
        "如果证据来自“用户：”开头的内容，你在结果里必须写成“你说过…”“你提到…”；如果证据来自“对方：”开头的内容，你才可以写“对方说…”“对方提到…”。",
        "如果输入文本里出现“用户：”“对方：”“待确认：”这类标记，你只能按这些标记理解说话方。",
        "所有系统提示、时间分隔、顶部状态栏文字、背景装饰文字，都不能当成任意一方的真实表达。",
        "你只能基于明确标记为“用户：”或“对方：”的内容做主体归因；“待确认：”只能作为弱参考，绝不能直接写成“对方说”或“你说”。",
        "如果聊天文本里出现乱码、残缺词、脱敏占位、背景广告字、验证码、长数字、孤立时间、系统提示、只有半句的碎片，请直接忽略，不要写进报告。",
        "如果一句证据不是明确出现在“用户：”或“对方：”下面，你就不要把它写成双方任何一方说过的话。",
        "如果某条聊天内容看起来像背景图上的字、页面装饰字、系统栏、弹窗说明、营销文案，也必须忽略。",
        "不要引用精确时间、手机号、订单号、验证码、长数字、哈希或截图里的背景装饰文字。遇到这类内容时，请忽略或改写成泛化表达。",
        "凡是出现 [时间]、[长数字已隐藏]、[编号已隐藏]、[社交账号已隐藏]、[已隐藏] 这类脱敏片段，都不要写进报告或判断。",
        "如果关键判断依赖的说话方不明确，你必须在结果里保守处理，降低结论强度，不要强行归因；但如果待确认内容主题明确，可以给出低强度、低确定性的弱判断。",
        "summary 要非常短，用户一眼就能看懂。summary 里的判断、提醒、建议，尽量点明主体是谁：是用户该做什么，还是对方表现出什么。",
        "report 要像一个很懂关系、也敢提醒用户别上头的朋友写给用户看的结果页，语气自然、克制、有温度，但不能油腻。",
        "如果内容太长，就主动压缩成更短、更好读的句子。",
        "summary 中：judgment 不超过 22 个字，keyReminder 不超过 20 个字，nextStep 不超过 30 个字。",
        "report 中先给一句结论 leadConclusion，必须短、直、像先说结论，不超过 24 个字。",
        "report 中：why / positiveSignals / riskSignals / suggestedActions / notSuggestedActions 每条尽量控制在 28 个字内。",
        "why 每条都尽量明确说清楚是谁说了什么、谁表现出什么。不要出现主体不明的抽象判断。",
        "如果你不能 100% 确定一句话是谁说的，就不要写成“对方说…”或“你说…”，要改成更保守的表达，比如“聊天里出现过…”“从截图里能看到…”。",
        `当前测试场景：${this.mockScenarioService.normalizeScenario(input.scenario)}`,
        `聊天解析文本：${parsedText || "无解析文本，按当前关系判断场景生成最合理结果"}`,
        '{"summary":{"judgment":"...","keyReminder":"...","nextStep":"..."},"report":{"leadConclusion":"...","judgment":"...","keyReminder":"...","nextStep":"...","why":["..."],"positiveSignals":["..."],"riskSignals":["..."],"suggestedActions":["..."],"notSuggestedActions":["..."]}}'
      ].join("\n");

      const parsed = await this.callJsonModel<{
        summary: AnalysisSummary;
        report: AnalysisReport;
      }>({
        config,
        model: config.analysisModel,
        system:
          "你是中文关系分析产品的结果生成器，只返回合法 JSON。表达要自然、好读、有温度，不要写得像机器报告。分析聊天时一定严格区分用户和对方：`用户：`就是用户本人，`对方：`就是聊天对象，绝不能互换。遇到待确认或背景文字时必须保守，不要乱认人。写判断时，尽量明确点出“对方”“你”各自的状态。只有能明确确认说话方时，才允许写“对方说”或“你说”；否则只能写“聊天里出现过…”这类保守表达。",
        user: content
      });

      return {
        summary: this.normalizeSummary(parsed.summary),
        report: this.normalizeReport(parsed.report)
      };
    } catch {
      const fallback = this.mockScenarioService.buildAnalysis(input);
      return { summary: fallback.summary, report: fallback.report };
    }
  }

  private readConfig(): LlmConfig | null {
    const apiKey = process.env.AI_API_KEY?.trim();
    const baseUrl = process.env.AI_BASE_URL?.trim();
    const chatModel = process.env.AI_CHAT_MODEL?.trim();
    const analysisModel = process.env.AI_ANALYSIS_MODEL?.trim();

    if (!apiKey || !baseUrl || !chatModel || !analysisModel) {
      return null;
    }

    return { apiKey, baseUrl, chatModel, analysisModel };
  }

  private async callJsonModel<T>(input: {
    config: LlmConfig;
    model: string;
    system: string;
    user: string;
  }): Promise<T> {
    const response = await fetch(`${input.config.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${input.config.apiKey}`
      },
      body: JSON.stringify({
        model: input.model,
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.user }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`LLM request failed: ${response.status}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const raw = payload.choices?.[0]?.message?.content ?? "{}";
    return JSON.parse(raw) as T;
  }

  private normalizeSummary(summary: AnalysisSummary | undefined): AnalysisSummary {
    const fallback = this.mockScenarioService.buildAnalysis({ scenario: "default" }).summary;
    return {
      judgment: this.readText(summary?.judgment, fallback.judgment),
      keyReminder: this.readText(summary?.keyReminder, fallback.keyReminder),
      nextStep: this.readText(summary?.nextStep, fallback.nextStep)
    };
  }

  private normalizeReport(report: AnalysisReport | undefined): AnalysisReport {
    const fallback = this.mockScenarioService.buildAnalysis({ scenario: "default" }).report;
    return {
      leadConclusion: this.readText(report?.leadConclusion || report?.judgment, fallback.judgment),
      judgment: this.readText(report?.judgment, fallback.judgment),
      keyReminder: this.readText(report?.keyReminder, fallback.keyReminder),
      nextStep: this.readText(report?.nextStep, fallback.nextStep),
      why: this.readArray(report?.why, fallback.why),
      positiveSignals: this.readArray(report?.positiveSignals, fallback.positiveSignals),
      riskSignals: this.readArray(report?.riskSignals, fallback.riskSignals),
      suggestedActions: this.readArray(report?.suggestedActions, fallback.suggestedActions),
      notSuggestedActions: this.readArray(report?.notSuggestedActions, fallback.notSuggestedActions)
    };
  }

  private readText(value: string | undefined, fallback: string) {
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
  }

  private readArray(value: string[] | undefined, fallback: string[]) {
    if (!Array.isArray(value)) return fallback;
    const items = value.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean);
    return items.length ? items : fallback;
  }

  private shouldReturnOcrFallback(parsedText: string) {
    if (!parsedText) {
      return false;
    }

    if (parsedText.includes("[[OCR_UNAVAILABLE]]")) {
      return true;
    }

    const explicitSpeakerLines = (parsedText.match(/^(用户|对方)：/gm) ?? []).length;
    const uncertainLines = (parsedText.match(/^待确认：/gm) ?? []).length;

    if (explicitSpeakerLines === 0 && uncertainLines >= 2) {
      return true;
    }

    if (explicitSpeakerLines < 2 && uncertainLines > explicitSpeakerLines + 1) {
      return true;
    }

    return false;
  }

  private buildOcrFallbackReport(isUnavailable: boolean) {
    const summary: AnalysisSummary = {
      judgment: isUnavailable ? "截图暂时无法可靠识别" : "这组截图暂时不适合直接下判断",
      keyReminder: isUnavailable ? "当前还没拿到可用聊天文本" : "说话方和关键内容还不够清楚",
      nextStep: isUnavailable ? "建议改用粘贴聊天文字，或先接入真实 OCR" : "补一段更清晰、能分清双方说话的聊天片段"
    };

    const report: AnalysisReport = {
      leadConclusion: isUnavailable ? "先别急着分析，先拿到可读文本。" : "先补清晰聊天，再做关系判断。",
      judgment: summary.judgment,
      keyReminder: summary.keyReminder,
      nextStep: summary.nextStep,
      why: [
        isUnavailable ? "当前环境还没接入真实 OCR，截图内容无法稳定提取。" : "当前截图里“用户”和“对方”的说话方还不够稳定。",
        "如果主体归因不清，继续分析只会把双方的话混在一起。",
        "这时候硬给关系结论，反而容易把你带偏。"
      ],
      positiveSignals: ["至少已经发现这份截图现在不适合直接下结论。"],
      riskSignals: ["说话方不清会直接影响结论方向。", "背景字、系统字、碎片内容会干扰判断。"],
      suggestedActions: [
        "优先上传更完整、能看清左右气泡的截图。",
        "或直接粘贴一段最近最关键的聊天文字。"
      ],
      notSuggestedActions: ["不要基于这份模糊截图做关系判断。", "不要把背景字或碎片句子当成对方真实表达。"]
    };

    return { summary, report };
  }
}

