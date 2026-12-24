import { Args, Context, Mutation, Resolver } from '@nestjs/graphql';
import { User } from '../user/user.model';
import { LoginInput } from './inputs';
import type { GQLContext } from '@dispatcher/graphql';
import { AuthService } from './auth.service';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => User)
  async login(@Args('loginInput') input: LoginInput, @Context() ctx: GQLContext): Promise<User> {
    return this.authService.login(input, ctx.res);
  }
}
