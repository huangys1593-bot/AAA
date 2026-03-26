import { Module } from "@nestjs/common";
import { AiOrchestratorService } from "./ai-orchestrator.service";
import { LiveAiService } from "./live-ai.service";
import { MockScenarioService } from "./mock-scenario.service";

@Module({
  providers: [AiOrchestratorService, MockScenarioService, LiveAiService],
  exports: [AiOrchestratorService]
})
export class AiOrchestratorModule {}
