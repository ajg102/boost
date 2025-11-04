import { knex, MetricsEvent } from "@boost/db";

const emitMetric = async (event: Omit<MetricsEvent, "id">) => {
  const db = knex();
  await db("metrics_event").insert(event);
};

export default emitMetric;
