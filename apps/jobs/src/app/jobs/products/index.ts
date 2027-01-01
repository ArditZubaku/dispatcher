import { Jobs, LoadProductsMessage, PulsarClient } from '@dispatcher/pulsar';
import { Job } from '../../decorators';
import { AbstractJob } from '../abstract-job';

@Job({
  name: Jobs.LoadProducts,
  description: 'Loads uploaded product data into the database after enrichment.',
})
export class LoadProducts extends AbstractJob<LoadProductsMessage> {
  protected messageClass = LoadProductsMessage;

  constructor(pulsarClient: PulsarClient) {
    super(pulsarClient, Jobs.LoadProducts);
  }
}
