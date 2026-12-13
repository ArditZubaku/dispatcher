import { Producer } from 'pulsar-client';
import { PulsarClient } from '@dispatcher/pulsar';
import { OnModuleInit } from '@nestjs/common';

export abstract class AbstractJob<
  T extends object = Record<string, unknown>,
> implements OnModuleInit {
  private producer!: Producer;
  protected abstract readonly topic: string;

  constructor(private readonly pulsarClient: PulsarClient) {}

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
