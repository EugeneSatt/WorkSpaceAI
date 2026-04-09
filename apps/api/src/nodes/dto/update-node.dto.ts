import { PartialType } from "@nestjs/mapped-types";

import { NodePayloadDto } from "./node-payload.dto";

export class UpdateNodeDto extends PartialType(NodePayloadDto) {}
