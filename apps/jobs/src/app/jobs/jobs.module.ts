import { Module } from '@nestjs/common';
import { Fibonacci } from './fibonacci';

@Module({
  providers: [Fibonacci],
})
export class JobsModule {}
