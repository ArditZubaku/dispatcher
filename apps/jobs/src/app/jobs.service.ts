import { BadRequestException, Injectable, OnModuleInit } from '@nestjs/common';
import { DiscoveredClassWithMeta, DiscoveryService } from '@golevelup/nestjs-discovery';
import { JOB_METADATA_KEY } from './decorators';
import { AbstractJob } from './jobs/abstract-job';
import { JobMetadata } from './interfaces';

@Injectable()
export class JobsService implements OnModuleInit {
  private jobs: DiscoveredClassWithMeta<JobMetadata>[] = [];

  constructor(private readonly discoveryService: DiscoveryService) {}

  async onModuleInit() {
    this.jobs = await this.discoveryService.providersWithMetaAtKey(JOB_METADATA_KEY);
  }

  getJobs() {
    return this.jobs.map((j) => j.meta);
  }

  async executeJob(name: string) {
    const job = this.jobs.find((j) => j.meta.name === name);
    if (!job) {
      throw new BadRequestException(`Job ${name} does not exist.`);
    }

    await (job.discoveredClass.instance as AbstractJob).execute({});

    return job.meta;
  }
}
