import { getAuthUrl } from "app/actions/integrations/getAuthUrl";
import { Card } from "components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "components/ui/dialog";
import { Plus } from "lucide-react";
import { isErr } from "models/error/utils";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import ProviderIcon from "../providers/icon";

const INTEGRATION_CONNECTIONS: { id: string; name: string; providerId: string }[] = [
  {
    id: "monday",
    name: "Monday.com",
    providerId: "monday",
  },

  {
    id: "hubspot",
    name: "Hubspot",
    providerId: "hubspot",
  },
];
function NewConnection() {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const handleConnectNewProvider = async (providerName: string) => {
    if (!tenantSlug) {
      toast.error("Tenant not found");
      return;
    }
    const authUrl = await getAuthUrl(providerName, tenantSlug);
    if (isErr(authUrl)) {
      toast.error(authUrl.error.message);
      return;
    }
    window.location.href = authUrl.data;
  };
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="cursor-pointer border-2 border-dashed border-gray-300 rounded-lg p-4 flex flex-col items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition-all min-h-[120px]">
          <Plus size={24} className="mb-2" />
          <span className="font-medium">Connect New Provider</span>
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect New Provider</DialogTitle>
        </DialogHeader>
        <DialogDescription>Connect a new provider to your organization.</DialogDescription>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INTEGRATION_CONNECTIONS.map((connection) => (
            <Card
              key={connection.id}
              className="cursor-pointer hover:bg-muted/50 transition-all flex flex-col items-center justify-center"
              onClick={() => handleConnectNewProvider(connection.providerId)}
            >
              <div className="flex items-center justify-center bg-muted/50 rounded-md p-4">
                <ProviderIcon
                  provider={connection.providerId as "monday" | "hubspot"}
                  svgProps={{ className: "size-10" }}
                />
              </div>
              <h3 className="text-lg font-medium">{connection.name}</h3>
            </Card>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default NewConnection;
