import { Injectable } from "@nestjs/common";
import { LiveAiService } from "./live-ai.service";
import {
  AnalysisScenarioResult,
  AssistantPlan,
  MockScenarioService,
  type ConversationContext
} from "./mock-scenario.service";

@Injectable()
export class AiOrchestratorService {
  constructor(
    private readonly mockScenarioService: MockScenarioService,
    private readonly liveAiService: LiveAiService
  ) {}

  async planReply(input: {
    text: string;
    context: ConversationContext;
    scenario?: string | null;
  }): Promise<AssistantPlan> {
    if (this.getAiMode() === "mock") {
      return this.mockScenarioService.planReply(input);
    }

    return this.liveAiService.planReply(input);
  }

  async buildAnalysis(input: {
    parsedText?: string | null;
    scenario?: string | null;
  }): Promise<AnalysisScenarioResult> {
    if (this.getAiMode() === "mock") {
      return this.mockScenarioService.buildAnalysis(input);
    }

    const liveResult = await this.liveAiService.buildAnalysis(input);

    return {
      summary: liveResult.summary,
      report: liveResult.report,
      followupActions: [
        { type: "quick_followup", label: "为什么会这样判断？" },
        { type: "quick_followup", label: "我现在还要不要联系他？" }
      ]
    };
  }

  getScenario(input?: string | null) {
    const defaultScenario = process.env.DEFAULT_TEST_SCENARIO ?? "default";
    return this.mockScenarioService.normalizeScenario(input || defaultScenario);
  }

  private getAiMode() {
    return process.env.AI_MODE === "live" ? "live" : "mock";
  }
}
