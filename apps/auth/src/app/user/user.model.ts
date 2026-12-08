import { AbstractModel } from '@dispatcher/common';
import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class User extends AbstractModel {
  @Field(() => String)
  email: string;

  constructor(id: number, email: string) {
    super(id);
    this.email = email;
  }
}
