import { Producer } from 'pulsar-client';
import { PulsarClient, serialize } from '@dispatcher/pulsar';
import { BadRequestException, OnModuleInit } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

export abstract class AbstractJob<
  T extends object = Record<string, unknown>,
> implements OnModuleInit {
  private producer!: Producer;
  protected abstract messageClass: new () => T;

  constructor(
    private readonly pulsarClient: PulsarClient,
    private readonly topic: string,
  ) {}

  async execute(data: T) {
    if (!this.producer) {
      throw new Error(`Producer not initialized for topic "${this.topic}"`);
    }

    await this.validateData(data);

    if (Array.isArray(data)) {
      for (const msg of data) {
        await this.send(msg);
      }
      return;
    }

    await this.send(data);
  }

  async onModuleInit() {
    this.producer = await this.pulsarClient.newProducer(this.topic);
  }

  private async validateData(data: T) {
    const errors = await validate(plainToInstance(this.messageClass, data));

    if (errors.length) {
      throw new BadRequestException(`Job data is invalid: ${JSON.stringify(errors)}`);
    }
  }

  private async send(data: T) {
    await this.producer.send({ data: serialize(data) });
  }
}
