import { AbstractModel } from '@dispatcher/graphql';
import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class User extends AbstractModel {
  @Field(() => String)
  readonly email!: string;
}
