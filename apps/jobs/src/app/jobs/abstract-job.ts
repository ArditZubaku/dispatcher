import { Producer } from 'pulsar-client';
import { PulsarClient, serialize } from '@dispatcher/pulsar';
import { BadRequestException, Logger, OnModuleInit } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ValidationError, validateSync } from 'class-validator';

export abstract class AbstractJob<
  T extends object = Record<string, unknown>,
> implements OnModuleInit {
  private readonly logger = new Logger(AbstractJob.name);
  private producer!: Producer;
  protected abstract messageClass: new () => T;

  constructor(
    private readonly pulsarClient: PulsarClient,
    private readonly topic: string,
  ) {}

  async execute(data: T | T[]) {
    if (!this.producer) {
      throw new Error(`Producer not initialized for topic "${this.topic}"`);
    }

    const items = this.validateData(data);

    await Promise.allSettled(items.map((msg) => this.send(msg)));

    this.logger.log(`Dispatched ${items.length} message(s) to topic "${this.topic}"`);
  }

  async onModuleInit() {
    this.producer = await this.pulsarClient.newProducer(this.topic);
  }

  private validateData(data: T | T[]): T[] {
    const items = Array.isArray(data) ? data : [data];

    if (!items.length) {
      throw new BadRequestException('Job data cannot be empty.');
    }

    return items.map((item) => {
      const instance = plainToInstance(this.messageClass, item);
      const errors = validateSync(instance, { whitelist: true });

      if (errors.length) {
        const formatted = this.formatErrors(errors);
        this.logger.error(
          `Job data is invalid - ${JSON.stringify(formatted)}\nDATA-> ${JSON.stringify(item)}`,
        );
        throw new BadRequestException(`Job data is invalid: ${JSON.stringify(formatted)}`);
      }

      return instance;
    });
  }

  private formatErrors(errors: ValidationError[]) {
    return errors.map(({ property, constraints }) => ({
      property,
      constraints,
    }));
  }

  private async send(data: T) {
    await this.producer.send({ data: serialize(data) });
  }
}
