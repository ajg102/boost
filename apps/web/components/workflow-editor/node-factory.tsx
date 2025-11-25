import { NodeTypes } from "@xyflow/react";
import { HttpRequestNode } from "./execution-nodes/http-request/node";
import { MondayBoardNode } from "./execution-nodes/monday-board/node";
import { InitialNode } from "./initial-node";
import { BoostFormSubmissionNode } from "./trigger-nodes/boost-form-submission/node";
import { ManualTriggerNode } from "./trigger-nodes/manual-trigger/node";

export enum NodeType {
  INITIAL = "initial",
  HTTP_REQUEST = "HTTP_REQUEST",
  MANUAL_TRIGGER = "manual_trigger",
  MONDAY_BOARD = "monday_board",
  BOOST_FORM_SUBMISSION = "boost_form_submission",
}

export const nodeComponents = {
  [NodeType.INITIAL]: InitialNode,
  [NodeType.HTTP_REQUEST]: HttpRequestNode,
  [NodeType.MANUAL_TRIGGER]: ManualTriggerNode,
  [NodeType.MONDAY_BOARD]: MondayBoardNode,
  [NodeType.BOOST_FORM_SUBMISSION]: BoostFormSubmissionNode,
} as const satisfies NodeTypes;

export type RegisteredNodeType = keyof typeof nodeComponents;
