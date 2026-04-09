import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query
} from "@nestjs/common";
import { isUUID } from "class-validator";

import { CreateNodeDto } from "./dto/create-node.dto";
import { UpdateNodeDto } from "./dto/update-node.dto";
import { NodesService } from "./nodes.service";

@Controller("nodes")
export class NodesController {
  constructor(private readonly nodesService: NodesService) {}

  @Post()
  create(@Body() dto: CreateNodeDto) {
    return this.nodesService.create(dto);
  }

  @Get()
  findAll(@Query("spaceId") spaceId?: string) {
    if (!spaceId || !isUUID(spaceId)) {
      throw new BadRequestException("spaceId must be a valid UUID.");
    }

    return this.nodesService.findAll(spaceId);
  }

  @Patch(":id")
  update(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateNodeDto
  ) {
    return this.nodesService.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.nodesService.remove(id);
  }
}
