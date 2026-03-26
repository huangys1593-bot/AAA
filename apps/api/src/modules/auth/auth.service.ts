import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  sendCode(phone: string) {
    return {
      success: true,
      message: `验证码已发送到 ${phone}`
    };
  }

  async login(phone: string, code: string) {
    const safeCode = code?.trim() || "000000";
    const user = await this.prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone }
    });

    return {
      token: `dev-token-${user.id}-${safeCode}`,
      user: {
        id: user.id,
        phone: user.phone,
        createdAt: user.createdAt.toISOString()
      }
    };
  }

  async me() {
    const user =
      (await this.prisma.user.findFirst({ orderBy: { createdAt: "asc" } })) ??
      (await this.prisma.user.create({
        data: { phone: "13800138000" }
      }));

    return {
      user: {
        id: user.id,
        phone: user.phone,
        createdAt: user.createdAt.toISOString()
      }
    };
  }
}
