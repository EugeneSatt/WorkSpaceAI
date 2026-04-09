import { ConnectionType } from "@prisma/client";
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

export class CreateConnectionDto {
  @IsUUID()
  fromNodeId!: string;

  @IsUUID()
  toNodeId!: string;

  @IsEnum(ConnectionType)
  type!: ConnectionType;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  label?: string;
}
