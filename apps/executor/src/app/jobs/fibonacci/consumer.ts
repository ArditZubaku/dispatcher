import { Injectable, OnModuleInit } from '@nestjs/common';
import { FibonacciData, Jobs, PulsarClient, PulsarConsumer } from '@dispatcher/pulsar';
import { iterate } from 'fibonacci';

@Injectable()
export class FibonacciConsumer extends PulsarConsumer<FibonacciData> implements OnModuleInit {
  constructor(pulsarClient: PulsarClient) {
    super(pulsarClient, Jobs.Fibonnaci);
  }

  async onModuleInit(): Promise<void> {
    throw new Error('Unimplemented');
  }

  protected async onMessage(data: FibonacciData): Promise<void> {
    const result = iterate(data.iterations);
    this.logger.log(result);
  }
}
