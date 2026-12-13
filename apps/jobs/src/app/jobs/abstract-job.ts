import { Producer } from 'pulsar-client';
import { PulsarClient } from '@dispatcher/pulsar';
import { OnModuleInit } from '@nestjs/common';

export abstract class AbstractJob<
  T extends object = Record<string, unknown>,
> implements OnModuleInit {
  private producer!: Producer;

  constructor(
    private readonly pulsarClient: PulsarClient,
    private readonly topic: string,
  ) {}

  async execute(data: T) {
    if (!this.producer) {
      throw new Error(`Producer not initialized for topic "${this.topic}"`);
    }

    await this.producer.send({ data: Buffer.from(JSON.stringify(data)) });
  }

  async onModuleInit() {
    this.producer = await this.pulsarClient.newProducer(this.topic);
  }
}
