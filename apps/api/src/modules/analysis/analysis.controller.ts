import { Body, Controller, Get, Headers, Param, Post } from "@nestjs/common";
import { AnalysisService } from "./analysis.service";

@Controller("analysis")
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Post()
  createAnalysis(
    @Headers("x-bieji-scenario") scenario: string | undefined,
    @Body()
    body: {
      conversation_id: string;
      upload_id?: string;
      trigger_source?: "user_upload" | "ai_suggest" | "direct_request";
    }
  ) {
    return this.analysisService.createAnalysis(
      body.conversation_id,
      body.upload_id ?? null,
      body.trigger_source ?? "user_upload",
      scenario
    );
  }

  @Get(":id/status")
  getStatus(@Param("id") id: string) {
    return this.analysisService.getStatus(id);
  }

  @Get(":id/summary")
  getSummary(@Param("id") id: string) {
    return this.analysisService.getSummary(id);
  }
}
