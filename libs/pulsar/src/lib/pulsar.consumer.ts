import { Consumer, Message } from 'pulsar-client';
import { PulsarClient } from './pulsar.client';
import { OnModuleInit } from '@nestjs/common';

export abstract class PulsarConsumer implements OnModuleInit {
  private consumer!: Consumer;

  constructor(
    private readonly pulsarClient: PulsarClient,
    private readonly topic: string,
  ) {}

  async onModuleInit() {
    this.consumer = await this.pulsarClient.newConsumer(this.topic, this.onMessage.bind(this));
  }

  protected async acknowledge(msg: Message) {
    await this.consumer.acknowledge(msg);
  }

  protected abstract onMessage(msg: Message): Promise<void>;
}
