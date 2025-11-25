import { GlobeIcon } from "lucide-react";
import { NodeType } from "../node-factory";
import { NodeTypeOption } from "../node-selector";

const executionNodes: NodeTypeOption[] = [
  {
    label: "HTTP Request",
    icon: GlobeIcon,
    description: "Makes an HTTP request",
    type: NodeType.HTTP_REQUEST,
  },
  {
    label: "Monday Board",
    icon: "/logos/monday.svg",
    description: "Create an item in a Monday board",
    type: NodeType.MONDAY_BOARD,
  },
];

export default executionNodes;
