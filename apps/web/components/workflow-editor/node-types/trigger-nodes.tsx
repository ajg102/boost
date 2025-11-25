import { MousePointerIcon } from "lucide-react";
import { NodeType } from "../node-factory";
import { NodeTypeOption } from "../node-selector";

const triggerNodes: NodeTypeOption[] = [
  {
    label: "Trigger manually",
    icon: MousePointerIcon,
    description: "Runs the flow manually",
    type: NodeType.MANUAL_TRIGGER,
  },
  {
    label: "Boost Form Submission",
    icon: "/favicon.svg",
    description: "Triggers when a journey is created in Boost",
    type: NodeType.BOOST_FORM_SUBMISSION,
  },
];

export default triggerNodes;
