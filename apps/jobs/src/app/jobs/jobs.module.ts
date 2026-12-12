import { Module } from '@nestjs/common';
import { Fibonacci } from './fibonacci';
import { DiscoveryModule } from '@golevelup/nestjs-discovery';
import { JobsResolver } from './jobs.resolver';
import { JobsService } from './jobs.service';
import { ClientsModule } from '@nestjs/microservices';
import { AUTH_SERVICE_NAME } from 'types/proto/auth';
import { GrpcConfig } from '@dispatcher/common';

@Module({
  imports: [
    DiscoveryModule,
    ClientsModule.register({
      clients: [
        {
          name: AUTH_SERVICE_NAME,
          ...GrpcConfig,
        },
      ],
    }),
  ],
  providers: [Fibonacci, JobsService, JobsResolver],
})
export class JobsModule {}
