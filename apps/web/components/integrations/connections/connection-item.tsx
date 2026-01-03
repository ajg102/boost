import { Button } from "components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "components/ui/item";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle2Icon, TrashIcon, XCircleIcon } from "lucide-react";
import ProviderIcon from "../providers/icon";

interface ConnectionItemProps {
  name: string;
  state: string;
  created_at: Date;
}

function ConnectionItem({ name, state, created_at }: ConnectionItemProps) {
  return (
    <Item variant="outline">
      <ItemMedia className="rounded-sm bg-muted/40 h-full  aspect-square">
        <ProviderIcon provider={name} svgProps={{ className: "size-9" }} />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{name}</ItemTitle>
        <ItemDescription className="flex items-center gap-2">
          {state === "active" ? (
            <span className="flex items-center text-green-600 gap-1">
              <CheckCircle2Icon className="size-4" /> Active
            </span>
          ) : (
            <span className="flex items-center text-red-600 gap-1">
              <XCircleIcon className="size-4" /> Inactive
            </span>
          )}{" "}
          - Added {formatDistanceToNow(created_at, { addSuffix: true })}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button variant="ghost" size="icon">
          <TrashIcon className="size-4" />
        </Button>
      </ItemActions>
    </Item>
  );
}

export default ConnectionItem;
