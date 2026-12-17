import { Injectable } from '@nestjs/common';
import { createPrismaService } from '@dispatcher/prisma';
import { PrismaClient } from '../../generated/prisma/client.js';

@Injectable()
export class PrismaService extends createPrismaService(PrismaClient) {}
