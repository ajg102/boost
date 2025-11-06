import { knex, MetricsEvent } from "@boost/db";
import { removePII } from "@coffeeandfun/remove-pii";
const emitMetric = async (event: Omit<MetricsEvent, "id">) => {
  const db = knex();
  const sanitizedProps = removePII(JSON.stringify(event.props));
  const sanitizedEvent = {
    ...event,
    props: JSON.parse(sanitizedProps),
  };
  await db("metrics_event").insert(sanitizedEvent);
};

export default emitMetric;
