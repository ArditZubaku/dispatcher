import { GrpcOptions, Transport } from '@nestjs/microservices';
import { AUTH_PACKAGE_NAME } from './types/proto/auth';
import { join } from 'node:path';

const baseDir = typeof __dirname !== 'undefined' ? __dirname : process.cwd();

export const GrpcConfig = (url: string): GrpcOptions => ({
  transport: Transport.GRPC,
  options: {
    url,
    package: AUTH_PACKAGE_NAME,
    protoPath: join(baseDir, 'proto/auth.proto'),
  },
});
