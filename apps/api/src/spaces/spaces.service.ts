import { Injectable } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";
import { CreateSpaceDto } from "./dto/create-space.dto";

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSpaceDto) {
    return this.prisma.client.space.create({
      data: {
        name: dto.name?.trim() || "Untitled Space"
      }
    });
  }

  async findAll() {
    return this.prisma.client.space.findMany({
      include: {
        _count: {
          select: {
            nodes: true
          }
        }
      },
      orderBy: {
        createdAt: "asc"
      }
    });
  }

  async remove(id: string) {
    return this.prisma.client.space.delete({
      where: {
        id
      }
    });
  }
}
