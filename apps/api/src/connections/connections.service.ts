import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";
import { CreateConnectionDto } from "./dto/create-connection.dto";

@Injectable()
export class ConnectionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateConnectionDto) {
    if (dto.fromNodeId === dto.toNodeId) {
      throw new BadRequestException("Connections must target another node.");
    }

    const [fromNode, toNode] = await Promise.all([
      this.prisma.client.node.findUnique({
        where: {
          id: dto.fromNodeId
        }
      }),
      this.prisma.client.node.findUnique({
        where: {
          id: dto.toNodeId
        }
      })
    ]);

    if (!fromNode || !toNode) {
      throw new NotFoundException("One or more nodes were not found.");
    }

    if (fromNode.spaceId !== toNode.spaceId) {
      throw new BadRequestException("Connections can only link nodes in the same space.");
    }

    const label = dto.label?.trim() ?? "";
    const existing = await this.prisma.client.connection.findFirst({
      where: {
        fromNodeId: dto.fromNodeId,
        toNodeId: dto.toNodeId,
        type: dto.type,
        label
      }
    });

    if (existing) {
      return existing;
    }

    return this.prisma.client.connection.create({
      data: {
        fromNodeId: dto.fromNodeId,
        toNodeId: dto.toNodeId,
        type: dto.type,
        label
      }
    });
  }

  async findAll(spaceId: string) {
    return this.prisma.client.connection.findMany({
      where: {
        fromNode: {
          spaceId
        },
        toNode: {
          spaceId
        }
      },
      orderBy: {
        createdAt: "asc"
      }
    });
  }

  async remove(id: string) {
    return this.prisma.client.connection.delete({
      where: {
        id
      }
    });
  }
}
