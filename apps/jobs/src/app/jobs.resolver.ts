import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Job } from './jobs/model';
import { ExecuteJobInput } from './inputs/execute-job';
import { JobsService } from './jobs.service';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '@dispatcher/graphql';

@Resolver()
export class JobsResolver {
  constructor(private readonly jobsService: JobsService) {}

  @UseGuards(GqlAuthGuard)
  @Query(() => [Job], { name: 'jobs' })
  getJobs(): Job[] {
    return this.jobsService.getJobs();
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => Job)
  async executeJob(@Args('executeJobInput') input: ExecuteJobInput) {
    return this.jobsService.executeJob(input.name, input.data);
  }
}
