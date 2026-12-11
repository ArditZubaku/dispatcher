import { AbstractModel } from '@dispatcher/common';
import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class User extends AbstractModel {
  @Field(() => String)
  readonly email!: string;
}
