import { Field, ObjectType } from '@nestjs/graphql';
import { JobMetadata } from '../interfaces';

@ObjectType()
export class Job implements JobMetadata {
  @Field()
  readonly name!: string;

  @Field()
  readonly description!: string;
}
