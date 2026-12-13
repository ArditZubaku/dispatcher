import { Injectable, OnModuleInit } from '@nestjs/common';
import { Jobs, PulsarClient, PulsarConsumer } from '@dispatcher/pulsar';
import { Message } from 'pulsar-client';

@Injectable()
export class FibonacciConsumer extends PulsarConsumer implements OnModuleInit {
  constructor(pulsarClient: PulsarClient) {
    super(pulsarClient, Jobs.Fibonnaci);
  }

  async onModuleInit(): Promise<void> {
    throw new Error('Unimplemented');
  }

  protected async onMessage(msg: Message): Promise<void> {
    console.log(msg);
    await this.acknowledge(msg);
  }
}
