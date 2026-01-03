"use client";
import ConnectionItem from "./connection-item";
import NewConnection from "./new-connection";

interface IntegrationConnection {
  id: string;
  name: string;
  provider: string;
  state: string;
  created_at: Date;
}

function IntegrationConnections({ connections }: { connections: IntegrationConnection[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {connections.map((connection) => (
        <ConnectionItem
          key={connection.id}
          name={connection.provider}
          state={connection.state}
          created_at={connection.created_at}
        />
      ))}
      <NewConnection />
    </div>
  );
}

export default IntegrationConnections;
