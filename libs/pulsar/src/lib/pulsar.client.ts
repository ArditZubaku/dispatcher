import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'pulsar-client';

@Injectable()
export class PulsarClient extends Client implements OnModuleDestroy {
  constructor(readonly cfgService: ConfigService) {
    super({
      serviceUrl: cfgService.getOrThrow<string>('PULSAR_SERVICE_URL'),
    });
  }

  async onModuleDestroy() {
    await this.close();
  }
}
