import { DynamicModule, Module, Type } from '@nestjs/common';
import { PrismaClientLike } from './prisma.service';

@Module({})
export class PrismaModule {
  static forRoot(prismaService: Type<PrismaClientLike>): DynamicModule {
    return {
      global: true,
      module: PrismaModule,
      providers: [prismaService],
      exports: [prismaService],
    };
  }
}
