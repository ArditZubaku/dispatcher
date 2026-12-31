import { GrpcOptions, Transport } from '@nestjs/microservices';
import { join } from 'node:path';
import { PACKAGES } from './packages';

const baseDir = typeof __dirname !== 'undefined' ? __dirname : process.cwd();

export const GrpcConfig = (url: string): GrpcOptions => ({
  transport: Transport.GRPC,
  options: {
    url,
    package: PACKAGES.Auth,
    protoPath: join(baseDir, 'proto/auth.proto'),
  },
});
