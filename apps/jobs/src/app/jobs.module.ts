import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DiscoveryModule } from '@golevelup/nestjs-discovery';
import { JobsResolver } from './jobs.resolver';
import { JobsService } from './jobs.service';
import { ClientsModule } from '@nestjs/microservices';
import { AUTH_PACKAGE_NAME, GrpcConfig } from '@dispatcher/grpc';
import { PulsarModule } from '@dispatcher/pulsar';
import { Fibonacci } from './jobs';

@Module({
  imports: [
    DiscoveryModule,
    PulsarModule,
    ClientsModule.registerAsync([
      {
        name: AUTH_PACKAGE_NAME,
        inject: [ConfigService],
        useFactory: (cfgService: ConfigService) =>
          GrpcConfig(cfgService.getOrThrow<string>('AUTH_GRPC_SERVICE_URL')),
      },
    ]),
  ],
  providers: [Fibonacci, JobsService, JobsResolver],
})
export class JobsModule {}
