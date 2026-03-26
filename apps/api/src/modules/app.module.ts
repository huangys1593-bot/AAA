import { Module } from "@nestjs/common";
import { AiOrchestratorModule } from "./ai-orchestrator/ai-orchestrator.module";
import { AuthModule } from "./auth/auth.module";
import { AnalysisModule } from "./analysis/analysis.module";
import { CommonStoreModule } from "./common/store.module";
import { ConversationsModule } from "./conversations/conversations.module";
import { HealthController } from "./health.controller";
import { PrivacyModule } from "./privacy/privacy.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ReportsModule } from "./reports/reports.module";
import { UploadsModule } from "./uploads/uploads.module";

@Module({
  imports: [
    PrismaModule,
    CommonStoreModule,
    AiOrchestratorModule,
    AuthModule,
    ConversationsModule,
    UploadsModule,
    AnalysisModule,
    ReportsModule,
    PrivacyModule
  ],
  controllers: [HealthController]
})
export class AppModule {}