import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsObject, IsString } from 'class-validator';
import GraphQLJSON from 'graphql-type-json';
import { JSONValue } from './json.type';

@InputType()
export class ExecuteJobInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  readonly name!: string;

  @Field(() => GraphQLJSON)
  @IsNotEmpty()
  @IsObject({ each: true })
  readonly data!: JSONValue | JSONValue[];
}
