"""
FastAPI service the frontend calls when a pipeline is run.

POST /pipelines/parse takes the pipeline's nodes and edges and returns
{ "num_nodes": int, "num_edges": int, "is_dag": bool }, where is_dag is a real
cycle check using Kahn's algorithm.
"""

from __future__ import annotations

from collections import defaultdict, deque
from typing import Any, Dict, List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="Conduit Pipeline API", version="1.0.0")

# Allow the local dev server on any localhost port (CRA may fall back to 3001/etc.
# when 3000 is taken), so this doesn't need editing per machine.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Permissive models: the frontend attaches arbitrary data to nodes/edges, and we
# only rely on ids and the source/target wiring.
class PipelineNode(BaseModel):
    id: str
    type: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    position: Optional[Dict[str, Any]] = None

    model_config = {"extra": "allow"}


class PipelineEdge(BaseModel):
    id: Optional[str] = None
    source: str
    target: str
    sourceHandle: Optional[str] = None
    targetHandle: Optional[str] = None

    model_config = {"extra": "allow"}


class Pipeline(BaseModel):
    nodes: List[PipelineNode] = Field(default_factory=list)
    edges: List[PipelineEdge] = Field(default_factory=list)


def is_dag(nodes: List[PipelineNode], edges: List[PipelineEdge]) -> bool:
    """Return True if the directed graph has no cycles (Kahn's algorithm).

    Only edges whose endpoints are both known nodes count. A self-loop leaves an
    in-degree that never resolves, so it correctly reads as a cycle.
    """
    node_ids = {n.id for n in nodes}
    adjacency: Dict[str, List[str]] = defaultdict(list)
    in_degree: Dict[str, int] = {nid: 0 for nid in node_ids}

    for edge in edges:
        if edge.source in node_ids and edge.target in node_ids:
            adjacency[edge.source].append(edge.target)
            in_degree[edge.target] += 1

    # Seed the queue with every node that has no incoming edges.
    queue: deque[str] = deque([nid for nid, deg in in_degree.items() if deg == 0])
    visited = 0

    while queue:
        current = queue.popleft()
        visited += 1
        for neighbor in adjacency[current]:
            in_degree[neighbor] -= 1
            if in_degree[neighbor] == 0:
                queue.append(neighbor)

    # If we visited every node, no cycle exists.
    return visited == len(node_ids)


@app.get("/")
def read_root() -> Dict[str, str]:
    """Liveness ping."""
    return {"Ping": "Pong"}


@app.post("/pipelines/parse")
def parse_pipeline(pipeline: Pipeline) -> Dict[str, Any]:
    """Report the pipeline's size and whether it is a DAG."""
    return {
        "num_nodes": len(pipeline.nodes),
        "num_edges": len(pipeline.edges),
        "is_dag": is_dag(pipeline.nodes, pipeline.edges),
    }
