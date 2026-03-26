import { Module } from "@nestjs/common";
import { CommonStoreModule } from "../common/store.module";
import { PrivacyController } from "./privacy.controller";
import { PrivacyService } from "./privacy.service";

@Module({
  imports: [CommonStoreModule],
  controllers: [PrivacyController],
  providers: [PrivacyService]
})
export class PrivacyModule {}
