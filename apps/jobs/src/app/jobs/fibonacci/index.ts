import { FibonacciData, Jobs, PulsarClient } from '@dispatcher/pulsar';
import { Job } from '../../decorators';
import { AbstractJob } from '../abstract-job';

@Job({
  name: Jobs.Fibonnaci,
  description: 'Generates a fibonacci sequence and stores it in the database.',
})
export class Fibonacci extends AbstractJob<FibonacciData> {
  protected messageClass = FibonacciData;

  constructor(pulsarClient: PulsarClient) {
    super(pulsarClient, Jobs.Fibonnaci);
  }
}
