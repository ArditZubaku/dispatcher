import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { DiscoveredClassWithMeta, DiscoveryService } from '@golevelup/nestjs-discovery';
import { JOB_METADATA_KEY } from './decorators';
import { AbstractJob } from './jobs/abstract-job';
import { JobMetadata } from './interfaces';
import { JSONValue } from './inputs/json.type';

@Injectable()
export class JobsService implements OnModuleInit {
  private readonly logger = new Logger(JobsService.name);
  private jobs: DiscoveredClassWithMeta<JobMetadata>[] = [];

  constructor(private readonly discoveryService: DiscoveryService) {}

  async onModuleInit() {
    this.jobs = await this.discoveryService.providersWithMetaAtKey(JOB_METADATA_KEY);
  }

  getJobs() {
    return this.jobs.map((j) => j.meta);
  }

  async executeJob(name: string, data: JSONValue) {
    const job = this.jobs.find((j) => j.meta.name === name);
    if (!job) {
      throw new BadRequestException(`Job ${name} does not exist.`);
    }

    if (!(job.discoveredClass.instance instanceof AbstractJob)) {
      this.logger.error('Job is not an instance of AbstractJob');
      throw new InternalServerErrorException('Job is not an instance of AbstractJob');
    }

    await job.discoveredClass.instance.execute(data);

    return job.meta;
  }
}
