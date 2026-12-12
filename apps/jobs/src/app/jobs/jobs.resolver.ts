import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Job } from './model';
import { ExecuteJobInput } from './inputs/execute-job';
import { JobsService } from './jobs.service';

@Resolver()
export class JobsResolver {
  constructor(private readonly jobsService: JobsService) {}

  @Query(() => [Job], { name: 'jobs' })
  getJobs(): Job[] {
    return this.jobsService.getJobs();
  }

  @Mutation(() => Job)
  async executeJob(@Args('executeJobInput') input: ExecuteJobInput) {
    return this.jobsService.executeJob(input.name);
  }
}
