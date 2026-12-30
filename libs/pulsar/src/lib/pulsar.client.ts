import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client, Consumer, Message, Producer } from 'pulsar-client';

@Injectable()
export class PulsarClient extends Client implements OnModuleDestroy {
  private readonly producers: Producer[] = [];
  private readonly consumers: Consumer[] = [];

  constructor(readonly cfgService: ConfigService) {
    super({
      serviceUrl: cfgService.getOrThrow<string>('PULSAR_SERVICE_URL'),
    });
  }

  async newProducer(topic: string) {
    const producer = await this.createProducer({ topic: topic, batchingEnabled: true });
    this.producers.push(producer);
    return producer;
  }

  async newConsumer(topic: string, listener: (msg: Message) => void) {
    const consumer = await this.subscribe({
      topic: topic,
      subscription: 'dispatcher',
      listener: listener,
      subscriptionType: 'Shared',
    });
    this.consumers.push(consumer);
    return consumer;
  }

  async onModuleDestroy() {
    await Promise.allSettled([
      ...this.producers.map((p) => p.close()),
      ...this.consumers.map((c) => c.close()),
    ]);
    await this.close();
  }
}
