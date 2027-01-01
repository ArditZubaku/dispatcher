import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DiscoveryModule } from '@golevelup/nestjs-discovery';
import { JobsResolver } from './jobs.resolver';
import { JobsService } from './jobs.service';
import { ClientsModule } from '@nestjs/microservices';
import { GrpcConfig, PACKAGES } from '@dispatcher/grpc';
import { PulsarModule } from '@dispatcher/pulsar';
import { Fibonacci } from './jobs';

@Module({
  imports: [
    DiscoveryModule,
    PulsarModule,
    ClientsModule.registerAsync([
      {
        name: PACKAGES.Auth,
        inject: [ConfigService],
        useFactory: (cfgService: ConfigService) => {
          return GrpcConfig({
            url: cfgService.getOrThrow<string>('AUTH_GRPC_SERVICE_URL'),
            package: PACKAGES.Auth,
          });
        },
      },
    ]),
  ],
  providers: [Fibonacci, JobsService, JobsResolver],
})
export class JobsModule {}
