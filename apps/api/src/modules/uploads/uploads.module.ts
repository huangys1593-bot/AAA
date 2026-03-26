import { Module } from "@nestjs/common";
import { CommonStoreModule } from "../common/store.module";
import { UploadsController } from "./uploads.controller";
import { UploadsOcrService } from "./uploads-ocr.service";
import { UploadsService } from "./uploads.service";

@Module({
  imports: [CommonStoreModule],
  controllers: [UploadsController],
  providers: [UploadsService, UploadsOcrService],
  exports: [UploadsService]
})
export class UploadsModule {}
