import { Module } from '@nestjs/common';
import { FibonacciConsumer } from './fibonacci/consumer';
import { PulsarModule } from '@dispatcher/pulsar';

@Module({
  imports: [PulsarModule],
  providers: [FibonacciConsumer],
})
export class JobsModule {}
