import { Injectable, OnModuleDestroy, OnModuleInit, Type } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';

export interface PrismaClientLike {
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
}

export function createPrismaService<T extends PrismaClientLike>(
  BaseClient: Type<T>,
): Type<T & OnModuleInit & OnModuleDestroy> {
  @Injectable()
  class BasePrismaService
    extends (BaseClient as Type<PrismaClientLike>)
    implements OnModuleInit, OnModuleDestroy
  {
    constructor(configService: ConfigService) {
      super({
        adapter: new PrismaPg({
          connectionString: configService.getOrThrow<string>('DATABASE_URL'),
        }),
      });
    }

    async onModuleInit() {
      await this.$connect();
    }

    async onModuleDestroy() {
      await this.$disconnect();
    }
  }

  return BasePrismaService as Type<T & OnModuleInit & OnModuleDestroy>;
}
