import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { ConnectionType, Node, NodeType, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateNodeDto } from "./dto/create-node.dto";
import { UpdateNodeDto } from "./dto/update-node.dto";
import {
  contentToText,
  deriveTitle,
  extractWikiLinks,
  inferNodeType,
  normalizeContent,
  normalizeMetadata,
  normalizePosition,
  readPosition,
  toWikiLabel
} from "./node-content.utils";

type NodeWriteInput = {
  type?: NodeType;
  title?: string;
  content?: Record<string, unknown>;
  position?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
};

@Injectable()
export class NodesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateNodeDto) {
    await this.ensureSpaceExists(dto.spaceId);

    return this.prisma.client.$transaction(async (tx) => {
      const prepared = this.prepareNodeData(dto);
      const node = await tx.node.create({
        data: {
          spaceId: dto.spaceId,
          ...prepared
        }
      });

      await this.syncWikiLinks(tx, node);
      return node;
    });
  }

  async findAll(spaceId: string) {
    return this.prisma.client.node.findMany({
      where: {
        spaceId
      },
      orderBy: {
        createdAt: "asc"
      }
    });
  }

  async update(id: string, dto: UpdateNodeDto) {
    const existing = await this.prisma.client.node.findUnique({
      where: {
        id
      }
    });

    if (!existing) {
      throw new NotFoundException("Node not found.");
    }

    return this.prisma.client.$transaction(async (tx) => {
      const prepared = this.prepareNodeData(dto, existing);
      const node = await tx.node.update({
        where: {
          id
        },
        data: prepared
      });

      await this.syncWikiLinks(tx, node);
      return node;
    });
  }

  async remove(id: string) {
    return this.prisma.client.node.delete({
      where: {
        id
      }
    });
  }

  private prepareNodeData(input: NodeWriteInput, currentNode?: Node) {
    const requestedType = input.type ?? currentNode?.type ?? NodeType.document;
    const rawContent = input.content ?? (currentNode?.content as Record<string, unknown>) ?? {};
    const resolvedType = inferNodeType(requestedType, rawContent);
    const normalizedContent = normalizeContent(resolvedType, rawContent);
    const normalizedTitle = deriveTitle(
      input.title,
      resolvedType,
      normalizedContent,
      input.title === undefined ? currentNode?.title : undefined
    );
    const normalizedPosition = normalizePosition(
      input.position,
      currentNode ? readPosition(currentNode.position) : { x: 120, y: 120 }
    );

    return {
      type: resolvedType,
      title: normalizedTitle,
      content: normalizedContent,
      position: normalizedPosition,
      metadata: normalizeMetadata(input.metadata, currentNode?.metadata)
    };
  }

  private async ensureSpaceExists(spaceId: string) {
    const space = await this.prisma.client.space.findUnique({
      where: {
        id: spaceId
      },
      select: {
        id: true
      }
    });

    if (!space) {
      throw new NotFoundException("Space not found.");
    }
  }

  private async syncWikiLinks(tx: Prisma.TransactionClient, node: Node) {
    const existingWikiConnections = await tx.connection.findMany({
      where: {
        fromNodeId: node.id,
        type: ConnectionType.reference,
        label: {
          startsWith: "[["
        }
      }
    });

    if (node.type !== NodeType.document) {
      if (existingWikiConnections.length > 0) {
        await tx.connection.deleteMany({
          where: {
            id: {
              in: existingWikiConnections.map((connection) => connection.id)
            }
          }
        });
      }

      return;
    }

    const text = contentToText(node.content);
    const wikiTitles = extractWikiLinks(text);

    if (wikiTitles.length === 0) {
      if (existingWikiConnections.length > 0) {
        await tx.connection.deleteMany({
          where: {
            id: {
              in: existingWikiConnections.map((connection) => connection.id)
            }
          }
        });
      }

      return;
    }

    const desiredLabels = new Set(wikiTitles.map(toWikiLabel));
    const staleConnectionIds = existingWikiConnections
      .filter((connection) => !desiredLabels.has(connection.label))
      .map((connection) => connection.id);

    if (staleConnectionIds.length > 0) {
      await tx.connection.deleteMany({
        where: {
          id: {
            in: staleConnectionIds
          }
        }
      });
    }

    const origin = readPosition(node.position);
    const selfTitle = node.title.trim().toLowerCase();

    for (let index = 0; index < wikiTitles.length; index += 1) {
      const wikiTitle = wikiTitles[index];
      if (wikiTitle.trim().toLowerCase() === selfTitle) {
        continue;
      }

      let linkedNode = await tx.node.findFirst({
        where: {
          spaceId: node.spaceId,
          NOT: {
            id: node.id
          },
          title: {
            equals: wikiTitle,
            mode: "insensitive"
          }
        },
        orderBy: {
          createdAt: "asc"
        }
      });

      if (!linkedNode) {
        linkedNode = await tx.node.create({
          data: {
            spaceId: node.spaceId,
            type: NodeType.document,
            title: wikiTitle,
            content: {
              text: ""
            },
            position: {
              x: origin.x + 80 + index * 28,
              y: origin.y + 80 + index * 28
            },
            metadata: {
              autoCreatedFromWikiLink: true
            }
          }
        });
      }

      const label = toWikiLabel(wikiTitle);
      const mismatchedIds = existingWikiConnections
        .filter((connection) => connection.label === label && connection.toNodeId !== linkedNode.id)
        .map((connection) => connection.id);

      if (mismatchedIds.length > 0) {
        await tx.connection.deleteMany({
          where: {
            id: {
              in: mismatchedIds
            }
          }
        });
      }

      const existing = await tx.connection.findFirst({
        where: {
          fromNodeId: node.id,
          toNodeId: linkedNode.id,
          type: ConnectionType.reference,
          label
        }
      });

      if (!existing) {
        await tx.connection.create({
          data: {
            fromNodeId: node.id,
            toNodeId: linkedNode.id,
            type: ConnectionType.reference,
            label
          }
        });
      }
    }
  }
}
