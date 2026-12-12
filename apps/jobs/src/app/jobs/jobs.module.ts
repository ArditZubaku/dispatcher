import { Module } from '@nestjs/common';
import { Fibonacci } from './fibonacci';
import { DiscoveryModule } from '@golevelup/nestjs-discovery';
import { JobsService } from './jobs.service';
import { JobsResolver } from './jobs.resolver';

@Module({
  imports: [DiscoveryModule],
  providers: [Fibonacci, JobsService, JobsResolver],
})
export class JobsModule {}
