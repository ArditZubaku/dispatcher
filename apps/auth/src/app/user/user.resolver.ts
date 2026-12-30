import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { User } from './user.model';
import { UserService } from './user.service';
import { CreateUserInput } from './inputs';
import { UseGuards } from '@nestjs/common';
import { GqlJwtAuthGuard } from '../auth/guards';
import { CurrentUser } from '../auth/current-user.decorator';
import type { TokenPayload } from '../auth/interfaces';

@Resolver(() => User)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @UseGuards(GqlJwtAuthGuard)
  @Query(() => [User], { name: 'users', nullable: false })
  async findAll(@CurrentUser() { userId }: TokenPayload) {
    console.log({ userId });
    return this.userService.findAll();
  }

  @UseGuards(GqlJwtAuthGuard)
  @Mutation(() => User)
  async createUser(@Args('createUserInput') input: CreateUserInput): Promise<User> {
    return this.userService.createUser(input);
  }
}
