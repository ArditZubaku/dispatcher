import { Module } from '@nestjs/common';
import { Fibonacci } from './fibonacci';
import { DiscoveryModule } from '@golevelup/nestjs-discovery';
import { JobsResolver } from './jobs.resolver';
import { JobsService } from './jobs.service';

@Module({
  imports: [DiscoveryModule],
  providers: [Fibonacci, JobsService, JobsResolver],
})
export class JobsModule {}
