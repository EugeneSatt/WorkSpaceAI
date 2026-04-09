import { Module } from "@nestjs/common";

import { ConnectionsModule } from "./connections/connections.module";
import { NodesModule } from "./nodes/nodes.module";
import { PrismaModule } from "./prisma/prisma.module";
import { SpacesModule } from "./spaces/spaces.module";

@Module({
  imports: [PrismaModule, SpacesModule, NodesModule, ConnectionsModule]
})
export class AppModule {}
