const MONDAY_ENDPOINT = "https://api.monday.com/v2";

async function mondayFetch<T>(
  apiKey: string,
  query: string,
  variables?: Record<string, any>
): Promise<T> {
  const res = await fetch(MONDAY_ENDPOINT, {
    method: "POST",
    headers: { Authorization: apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) {
    const msg = json.errors.map((e: any) => e.message).join("; ");
    throw new Error(`Monday API error: ${msg}`);
  }
  return json.data;
}

export default mondayFetch;
