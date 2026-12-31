import { GrpcOptions, Transport } from '@nestjs/microservices';
import { join } from 'node:path';
import { Package } from './packages';

const baseDir = typeof __dirname !== 'undefined' ? __dirname : process.cwd();

export const GrpcConfig = (cfg: { url: string; package: Package }): GrpcOptions => ({
  transport: Transport.GRPC,
  options: {
    url: cfg.url,
    package: cfg.package,
    protoPath: join(baseDir, `proto/${cfg.package}.proto`),
  },
});
