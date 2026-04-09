import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query
} from "@nestjs/common";
import { isUUID } from "class-validator";

import { CreateConnectionDto } from "./dto/create-connection.dto";
import { ConnectionsService } from "./connections.service";

@Controller("connections")
export class ConnectionsController {
  constructor(private readonly connectionsService: ConnectionsService) {}

  @Post()
  create(@Body() dto: CreateConnectionDto) {
    return this.connectionsService.create(dto);
  }

  @Get()
  findAll(@Query("spaceId") spaceId?: string) {
    if (!spaceId || !isUUID(spaceId)) {
      throw new BadRequestException("spaceId must be a valid UUID.");
    }

    return this.connectionsService.findAll(spaceId);
  }

  @Delete(":id")
  remove(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.connectionsService.remove(id);
  }
}
