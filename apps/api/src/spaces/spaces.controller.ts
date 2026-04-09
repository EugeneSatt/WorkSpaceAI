import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post } from "@nestjs/common";

import { CreateSpaceDto } from "./dto/create-space.dto";
import { SpacesService } from "./spaces.service";

@Controller("spaces")
export class SpacesController {
  constructor(private readonly spacesService: SpacesService) {}

  @Post()
  create(@Body() dto: CreateSpaceDto) {
    return this.spacesService.create(dto);
  }

  @Get()
  findAll() {
    return this.spacesService.findAll();
  }

  @Delete(":id")
  remove(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.spacesService.remove(id);
  }
}
