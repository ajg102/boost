import { WorkflowEdge, WorkflowNode } from "@boost/types";
import toposort from "toposort";

export function topologicalSort(nodes: WorkflowNode[], edges: WorkflowEdge[]) {
  if (edges.length === 0) {
    return nodes;
  }

  // Build a map for quick node lookup
  const nodeMap = new Map<string, WorkflowNode>(nodes.map((node) => [node.id, node]));

  // Validate that all edge references point to existing nodes
  const allNodeIds = new Set(nodeMap.keys());
  for (const edge of edges) {
    if (!allNodeIds.has(edge.source_node_id)) {
      throw new Error(`Edge references non-existent source node: ${edge.source_node_id}`);
    }
    if (!allNodeIds.has(edge.target_node_id)) {
      throw new Error(`Edge references non-existent target node: ${edge.target_node_id}`);
    }
  }

  // Build connections array from edges
  const connections: [string, string][] = edges.map((edge) => [
    edge.source_node_id,
    edge.target_node_id,
  ]);

  // Track which nodes are part of the graph (have edges)
  const connectedNodeIds = new Set<string>();
  for (const edge of edges) {
    connectedNodeIds.add(edge.source_node_id);
    connectedNodeIds.add(edge.target_node_id);
  }

  // Find isolated nodes (nodes with no edges)
  const isolatedNodes = nodes.filter((node) => !connectedNodeIds.has(node.id));

  let sortedNodeIds: string[] = [];
  try {
    // Perform topological sort on connected nodes
    sortedNodeIds = toposort(connections);
    // Remove duplicates (shouldn't happen, but defensive)
    sortedNodeIds = [...new Set(sortedNodeIds)];
  } catch (error) {
    // Check if it's a cyclic dependency error
    // toposort throws an error with message containing "Cyclic" or "circular"
    if (
      error instanceof Error &&
      (error.message.includes("Cyclic") ||
        error.message.includes("circular") ||
        error.message.includes("cycle"))
    ) {
      throw new Error("Cyclic dependency detected in workflow");
    }
    throw error;
  }

  // Map sorted IDs back to nodes
  const sortedNodes = sortedNodeIds
    .map((nodeId) => {
      const node = nodeMap.get(nodeId);
      if (!node) {
        // This shouldn't happen due to validation above, but defensive check
        throw new Error(`Node not found in map: ${nodeId}`);
      }
      return node;
    })
    .filter(Boolean);

  // Append isolated nodes at the end (they can be executed in any order)
  return [...sortedNodes, ...isolatedNodes];
}
