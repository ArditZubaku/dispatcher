import { Consumer, Message } from 'pulsar-client';
import { PulsarClient } from './pulsar.client';
import { Logger, OnModuleInit } from '@nestjs/common';
import { deserialize } from './serialize';

export abstract class PulsarConsumer<T extends object> implements OnModuleInit {
  private readonly logger = new Logger(this.topic);
  private consumer!: Consumer;

  constructor(
    private readonly pulsarClient: PulsarClient,
    private readonly topic: string,
  ) {}

  protected abstract onMessage(msg: T): Promise<void>;

  async onModuleInit() {
    this.consumer = await this.pulsarClient.newConsumer(this.topic, this.listener.bind(this));
  }

  protected async acknowledge(msg: Message) {
    await this.consumer.acknowledge(msg);
  }

  private async listener(msg: Message) {
    try {
      const data = deserialize<T>(msg.getData());
      this.logger.debug(`Received message: ${JSON.stringify(data)}`);
      await this.onMessage(data);
    } catch (e) {
      // We could send it to a DLT/RLT
      this.logger.error(e);
    } finally {
      this.acknowledge(msg);
    }
  }
}
