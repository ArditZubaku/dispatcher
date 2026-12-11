import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsStrongPassword } from 'class-validator';

@InputType()
export class LoginInput {
  @Field()
  @IsNotEmpty()
  readonly email!: string;

  @Field()
  @IsNotEmpty()
  @IsStrongPassword()
  readonly password!: string;
}
