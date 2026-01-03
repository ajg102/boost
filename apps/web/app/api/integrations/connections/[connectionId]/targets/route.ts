import { initDao, knex } from "@boost/db";
import { getMetadataAdapter } from "@boost/integrations";
import { obj, OpenFgaDao, user } from "@boost/openfga";
import { auth } from "auth";
import { AppError, safeApiRoute } from "models/error";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ connectionId: string }> }
) {
  const session = await auth();
  return safeApiRoute(
    request,
    async () => {
      if (!session) {
        return AppError.unauthorized();
      }
      const { connectionId } = await params;
      const db = knex();
      const dao = initDao(db);
      const crmData = await dao.integrations.getById(connectionId);
      if (!crmData) {
        return AppError.notFound("Connection not found");
      }
      const openfga = new OpenFgaDao();
      const allowed = await openfga.check({
        user: user(session.user.id),
        relation: "viewer",
        object: obj("tenant", crmData.tenant_id),
      });
      if (!allowed) {
        return AppError.forbidden();
      }
      const adapter = getMetadataAdapter(crmData.provider_name);
      const targets = await adapter.listTargets({ connection: crmData });
      return targets;
    },
    {
      session,
      metricName: "api.integrations.connections.targets",
    }
  );
}
