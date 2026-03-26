import { Injectable } from "@nestjs/common";

export type ConversationContext = {
  recentUserTexts: string[];
};

export type AssistantAction = {
  type: "quick_followup" | "open_upload_panel";
  label: string;
};

export type AssistantPlan = {
  text: string;
  actions: AssistantAction[];
};

export type AnalysisSummary = {
  judgment: string;
  keyReminder: string;
  nextStep: string;
};

export type AnalysisReport = {
  leadConclusion?: string;
  judgment: string;
  keyReminder: string;
  nextStep: string;
  why: string[];
  positiveSignals: string[];
  riskSignals: string[];
  suggestedActions: string[];
  notSuggestedActions: string[];
};

export type AnalysisScenarioResult = {
  summary: AnalysisSummary;
  report: AnalysisReport;
  followupActions: AssistantAction[];
};

export type TestScenario = "default" | "low-response" | "reply-advice" | "upload-analysis";

@Injectable()
export class MockScenarioService {
  normalizeScenario(scenario?: string | null): TestScenario {
    switch ((scenario ?? "").trim()) {
      case "low-response":
        return "low-response";
      case "reply-advice":
        return "reply-advice";
      case "upload-analysis":
        return "upload-analysis";
      default:
        return "default";
    }
  }

  planReply(input: { scenario?: string | null; text: string; context: ConversationContext }): AssistantPlan {
    const scenario = this.normalizeScenario(input.scenario);

    switch (scenario) {
      case "low-response":
        return {
          text: "先别急着往最坏处想。照你现在说的，更像是他在往后退一点，但还没到彻底没戏。你要是愿意，我们先把最后那次对话拆开看看。",
          actions: [{ type: "quick_followup", label: "最后那次对话里，他是怎么回我的？" }]
        };
      case "reply-advice":
        return {
          text: "行，你把你想发的原话扔给我。我先帮你看会不会太重，再一起改得自然一点。",
          actions: [
            { type: "quick_followup", label: "我想发这句话给他，你帮我看看" },
            { type: "quick_followup", label: "帮我想一个更自然的说法" }
          ]
        };
      case "upload-analysis":
        return {
          text: "可以，你把最近最关键那段聊天发我就行。我先帮你分清楚是谁在说什么，再陪你看这段互动到底卡在哪。",
          actions: []
        };
      case "default":
      default:
        return this.planDefaultReply(input);
    }
  }

  buildAnalysis(input: { scenario?: string | null; parsedText?: string | null }): AnalysisScenarioResult {
    const scenario = this.normalizeScenario(input.scenario);

    if (scenario === "reply-advice") {
      const summary: AnalysisSummary = {
        judgment: "你这边更适合先放轻语气",
        keyReminder: "别一股脑把情绪压给对方",
        nextStep: "先把你想说的话收短一点，再决定现在发不发。"
      };

      const followupActions: AssistantAction[] = [
        { type: "quick_followup", label: "帮我改这句话" },
        { type: "quick_followup", label: "现在发会不会太急？" }
      ];

      return {
        summary,
        report: {
          leadConclusion: "先别急着发，先把语气放轻。",
          judgment: summary.judgment,
          keyReminder: summary.keyReminder,
          nextStep: summary.nextStep,
          why: [
            "你现在更想立刻得到回应，但对方未必准备好接住这么重的信息。",
            "如果你这句话太长、太急，对方更容易往后缩。",
            "先把表达放轻，反而更容易把对话留住。"
          ],
          positiveSignals: ["你已经知道自己真正想沟通什么。", "这段关系还没到完全说不上话。"],
          riskSignals: ["你现在的情绪容易把语气拉重。", "你可能会为了回应一次说太多。"],
          suggestedActions: ["先把想说的话缩短。", "先留一个自然的开口方式。"],
          notSuggestedActions: ["把所有委屈一次性倒给对方。", "用追问或逼问去换回应。"]
        },
        followupActions
      };
    }

    const summary: AnalysisSummary = {
      judgment: "对方在放慢节奏，你这边先别急着推",
      keyReminder: "现在更需要稳住，而不是追着要答案",
      nextStep: "你先停一下，观察互动节奏，给对方留一点空间。"
    };

    const report: AnalysisReport = {
      leadConclusion: "先别急着推，先看他是不是在往后退。",
      judgment: summary.judgment,
      keyReminder: summary.keyReminder,
      nextStep: summary.nextStep,
      why: [
        "对方还会回应，但回得更克制，互动密度明显在往下降。",
        "一碰到关系定位这类话题，对方更容易收住，不太愿意往深处聊。",
        "现在还没到断联，但你一旦推进太快，对方更容易起防御。"
      ],
      positiveSignals: ["对方还在回你，没有完全把门关上。", "对方没有彻底拒绝联系，说明关系还留着缝。"],
      riskSignals: ["现在主动权更多在你这边。", "对方对深层情绪和关系定位比较回避。"],
      suggestedActions: ["你先把联系频率放低一点。", "先稳住自己的情绪，再看下一步。"],
      notSuggestedActions: ["频繁追问对方到底怎么想。", "靠不断付出来换回应。"]
    };

    const followupActions: AssistantAction[] =
      scenario === "upload-analysis"
        ? [
            { type: "quick_followup", label: "为什么会觉得是他在往后退？" },
            { type: "quick_followup", label: "我现在还要不要主动联系他？" }
          ]
        : [
            { type: "quick_followup", label: "最后那次对话里，他具体怎么回的？" },
            { type: "quick_followup", label: "我现在该不该主动联系他？" }
          ];

    return { summary, report, followupActions };
  }

  private planDefaultReply(input: { text: string; context: ConversationContext }): AssistantPlan {
    const text = input.text.trim();
    const normalized = text.toLowerCase();
    const recent = input.context.recentUserTexts.join(" ");

    if (this.matchesMetaQuestion(normalized)) {
      return {
        text: "先别急着研究我。你可以先把我当成一个站你这边、陪你把这段关系理清的人。你现在最卡的是哪一段？",
        actions: [
          { type: "quick_followup", label: "我想先从头说说" },
          { type: "quick_followup", label: "最后那次对话最卡我" }
        ]
      };
    }

    if (this.matchesUploadIntent(normalized)) {
      return {
        text: "可以，你把最近最关键的一段聊天给我。我先帮你分清楚谁在说什么，再陪你一起看这段互动。",
        actions: []
      };
    }

    if (this.matchesActionDecision(normalized)) {
      return {
        text: "先别急着动。我们先把对方这几天到底是在降温，还是只是状态不好看清楚。你想先聊最后那次对话，还是直接把聊天给我？",
        actions: [{ type: "quick_followup", label: "最后那次对话里，他是怎么回我的？" }]
      };
    }

    if (this.matchesRelationshipJudgment(normalized)) {
      return {
        text: "我先跟你一起捋一下。照你现在说的，更像是关系在降温，不一定就是彻底结束。你要是愿意，跟我说说最后那次对话，或者把聊天给我。",
        actions: [{ type: "quick_followup", label: "最后那次对话里，他是怎么回我的？" }]
      };
    }

    if (this.matchesDistress(normalized, recent)) {
      return {
        text: "我懂，你现在心里肯定挺乱的。我们先不急着下结论，也别自己先吓自己。你先告诉我，最扎心的是哪一段？",
        actions: [
          { type: "quick_followup", label: "最后那次对话最扎心" },
          { type: "quick_followup", label: "我想先把事情顺一遍" }
        ]
      };
    }

    return {
      text: "我在，你慢慢说。别急着替对方下结论，我们先把现在这件事理清。",
      actions: []
    };
  }

  private matchesMetaQuestion(text: string) {
    return ["你是谁", "你是什么模型", "你和", "豆包", "deepseek", "chatgpt", "区别"].some((keyword) =>
      text.includes(keyword)
    );
  }

  private matchesUploadIntent(text: string) {
    return ["上传", "聊天记录", "截图", "帮我分析", "给你看"].some((keyword) => text.includes(keyword));
  }

  private matchesActionDecision(text: string) {
    return ["该不该", "要不要", "主动", "联系", "这句话"].some((keyword) => text.includes(keyword));
  }

  private matchesRelationshipJudgment(text: string) {
    return ["什么意思", "还有没有机会", "不回", "冷淡", "还爱"].some((keyword) => text.includes(keyword));
  }

  private matchesDistress(text: string, recent: string) {
    return ["难受", "焦虑", "不安", "崩溃", "不知道怎么办", "乱"].some(
      (keyword) => text.includes(keyword) || recent.includes(keyword)
    );
  }
}

