import { Jobs, PulsarClient } from '@dispatcher/pulsar';
import { Job } from '../../decorators';
import { AbstractJob } from '../abstract-job';
import { Data } from './data.interface';

@Job({
  name: Fibonacci.name,
  description: 'Generates a fibonacci sequence and stores it in the database.',
})
export class Fibonacci extends AbstractJob<Data> {
  constructor(pulsarClient: PulsarClient) {
    super(pulsarClient, Jobs.Fibonnaci);
  }
}
