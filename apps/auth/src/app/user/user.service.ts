import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { type Prisma } from '../../generated/prisma/client';
import { hash } from 'bcryptjs';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany();
  }

  async createUser(input: Prisma.UserCreateInput) {
    return this.prisma.user.create({
      data: {
        email: input.email,
        password: await hash(input.password, 10),
      },
      omit: {
        password: true,
      },
    });
  }

  async getUser(args: Prisma.UserWhereUniqueInput): Promise<Prisma.UserModel> {
    return this.prisma.user.findUniqueOrThrow({
      where: args,
    });
  }
}
