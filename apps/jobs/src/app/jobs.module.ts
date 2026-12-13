import { Module } from '@nestjs/common';
import { Fibonacci } from './jobs/fibonacci/fibonacci';
import { DiscoveryModule } from '@golevelup/nestjs-discovery';
import { JobsResolver } from './jobs.resolver';
import { JobsService } from './jobs.service';
import { ClientsModule } from '@nestjs/microservices';
import { AUTH_PACKAGE_NAME } from 'types/proto/auth';
import { GrpcConfig } from '@dispatcher/common';
import { PulsarModule } from '@dispatcher/pulsar';

@Module({
  imports: [
    DiscoveryModule,
    PulsarModule,
    ClientsModule.register({
      clients: [
        {
          name: AUTH_PACKAGE_NAME,
          ...GrpcConfig,
        },
      ],
    }),
  ],
  providers: [Fibonacci, JobsService, JobsResolver],
})
export class JobsModule {}
