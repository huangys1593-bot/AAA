import { Controller, Delete, Get, NotFoundException, Param } from "@nestjs/common";
import { ReportsService } from "./reports.service";

@Controller("reports")
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get(":id")
  async getReport(@Param("id") id: string) {
    const report = await this.reportsService.getReport(id);
    if (!report) {
      throw new NotFoundException("报告不存在");
    }

    return { report };
  }

  @Delete(":id")
  deleteReport(@Param("id") id: string) {
    return this.reportsService.deleteReport(id);
  }
}
