"""
Tests for the backend: is_dag() cycle detection and the POST /pipelines/parse
{num_nodes, num_edges, is_dag} response. Run with `pytest` from backend/.
"""

from fastapi.testclient import TestClient

from main import app, is_dag, PipelineNode, PipelineEdge

client = TestClient(app)


def _nodes(ids):
    return [PipelineNode(id=i) for i in ids]


def _edges(pairs):
    return [PipelineEdge(id=f"e{i}", source=s, target=t) for i, (s, t) in enumerate(pairs)]


# is_dag (pure function)
class TestIsDag:
    def test_simple_chain_is_acyclic(self):
        assert is_dag(_nodes(["a", "b", "c"]), _edges([("a", "b"), ("b", "c")])) is True

    def test_no_edges_is_acyclic(self):
        assert is_dag(_nodes(["a", "b", "c"]), []) is True

    def test_empty_graph_is_acyclic(self):
        assert is_dag([], []) is True

    def test_mutual_cycle_detected(self):
        assert is_dag(_nodes(["a", "b"]), _edges([("a", "b"), ("b", "a")])) is False

    def test_self_loop_is_cyclic(self):
        assert is_dag(_nodes(["a"]), _edges([("a", "a")])) is False

    def test_longer_cycle_detected(self):
        edges = _edges([("a", "b"), ("b", "c"), ("c", "d"), ("d", "b")])
        assert is_dag(_nodes(["a", "b", "c", "d"]), edges) is False

    def test_dangling_edges_to_unknown_nodes_are_ignored(self):
        assert is_dag(_nodes(["a", "b"]), _edges([("a", "x")])) is True

    def test_diamond_is_acyclic(self):
        edges = _edges([("a", "b"), ("a", "c"), ("b", "d"), ("c", "d")])
        assert is_dag(_nodes(["a", "b", "c", "d"]), edges) is True


# POST /pipelines/parse
class TestParseEndpoint:
    def test_returns_required_contract_keys(self):
        resp = client.post("/pipelines/parse", json={"nodes": [], "edges": []})
        assert resp.status_code == 200
        body = resp.json()
        assert set(["num_nodes", "num_edges", "is_dag"]).issubset(body.keys())

    def test_counts_nodes_and_edges(self):
        payload = {
            "nodes": [{"id": "a"}, {"id": "b"}, {"id": "c"}],
            "edges": [
                {"id": "e0", "source": "a", "target": "b"},
                {"id": "e1", "source": "b", "target": "c"},
            ],
        }
        body = client.post("/pipelines/parse", json=payload).json()
        assert body["num_nodes"] == 3
        assert body["num_edges"] == 2
        assert body["is_dag"] is True

    def test_detects_cycle_over_the_wire(self):
        payload = {
            "nodes": [{"id": "a"}, {"id": "b"}],
            "edges": [
                {"id": "e0", "source": "a", "target": "b"},
                {"id": "e1", "source": "b", "target": "a"},
            ],
        }
        body = client.post("/pipelines/parse", json=payload).json()
        assert body["is_dag"] is False

    def test_empty_pipeline(self):
        body = client.post("/pipelines/parse", json={"nodes": [], "edges": []}).json()
        assert body == {"num_nodes": 0, "num_edges": 0, "is_dag": True}

    def test_accepts_extra_node_fields(self):
        # The frontend attaches data/position/type — the endpoint must tolerate it.
        payload = {
            "nodes": [
                {"id": "a", "type": "customInput", "data": {"name": "x"}, "position": {"x": 0, "y": 0}},
                {"id": "b", "type": "customOutput", "data": {}, "position": {"x": 1, "y": 1}},
            ],
            "edges": [
                {"id": "e0", "source": "a", "target": "b", "sourceHandle": "a-value", "targetHandle": "b-value"}
            ],
        }
        resp = client.post("/pipelines/parse", json=payload)
        assert resp.status_code == 200
        assert resp.json()["num_nodes"] == 2
