import { Module } from "@nestjs/common";
import { CommonStoreModule } from "../common/store.module";
import { AiOrchestratorModule } from "../ai-orchestrator/ai-orchestrator.module";
import { ConversationsController } from "./conversations.controller";
import { ConversationsService } from "./conversations.service";

@Module({
  imports: [CommonStoreModule, AiOrchestratorModule],
  controllers: [ConversationsController],
  providers: [ConversationsService],
  exports: [ConversationsService]
})
export class ConversationsModule {}