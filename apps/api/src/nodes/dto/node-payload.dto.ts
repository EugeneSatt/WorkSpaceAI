import { NodeType } from "@prisma/client";
import { IsEnum, IsObject, IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

export class NodePayloadDto {
  @IsOptional()
  @IsEnum(NodeType)
  type?: NodeType;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  title?: string;

  @IsOptional()
  @IsObject()
  content?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  position?: Record<string, unknown>;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

export class NodeSpaceDto extends NodePayloadDto {
  @IsUUID()
  spaceId!: string;
}
