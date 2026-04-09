import { IsOptional, IsString, MaxLength } from "class-validator";

export class CreateSpaceDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;
}
