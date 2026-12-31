import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JobsModule } from './jobs.module';
import { GraphQLModuleConfig } from '@dispatcher/graphql';
import { LoggerModule } from '@dispatcher/nestjs';
import { UploadsModule } from './uploads/uploads.module';

@Module({
  imports: [
    LoggerModule,
    ConfigModule.forRoot({ isGlobal: true }),
    JobsModule,
    GraphQLModuleConfig(),
    UploadsModule,
  ],
})
export class AppModule {}
