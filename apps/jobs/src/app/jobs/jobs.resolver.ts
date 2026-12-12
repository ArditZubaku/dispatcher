import { Query, Resolver } from '@nestjs/graphql';
import { Job } from './model';
import { JobsService } from './jobs.service';
import { AbstractJob } from './abstract-job';

@Resolver()
export class JobsResolver {
  constructor(private readonly jobsService: JobsService) {}

  @Query(() => [Job], { name: 'jobs' })
  getJobs(): AbstractJob[] {
    return this.jobsService.getJobs();
  }
}
