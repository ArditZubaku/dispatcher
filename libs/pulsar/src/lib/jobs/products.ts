import { IsInt, IsNotEmpty, IsNumber, IsString, Max, Min } from 'class-validator';

export class LoadProductsMessage {
  @IsString()
  @IsNotEmpty()
  readonly name!: string;

  @IsString()
  @IsNotEmpty()
  readonly category!: string;

  @IsNumber()
  @Min(0)
  readonly price!: number;

  @IsInt()
  @Min(0)
  readonly stock!: number;

  @IsNumber()
  @Min(1)
  @Max(5)
  readonly rating!: number;

  @IsString()
  @IsNotEmpty()
  readonly description!: string;
}
