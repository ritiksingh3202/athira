import re
import uuid
from typing import Any

# Minimal stopword list for demo keyword extraction
_STOP = {
    "the",
    "a",
    "an",
    "and",
    "or",
    "to",
    "of",
    "in",
    "on",
    "for",
    "is",
    "are",
    "was",
    "were",
    "be",
    "been",
    "it",
    "this",
    "that",
    "with",
    "as",
    "at",
    "by",
    "from",
    "we",
    "you",
    "i",
    "they",
    "he",
    "she",
    "can",
    "could",
    "would",
    "should",
    "about",
    "into",
    "so",
    "if",
    "then",
    "than",
    "but",
    "not",
    "what",
    "how",
    "when",
    "why",
    "who",
    "which",
    "there",
    "here",
    "my",
    "your",
    "our",
    "their",
    "me",
    "us",
    "them",
    "do",
    "does",
    "did",
    "have",
    "has",
    "had",
    "will",
    "just",
    "like",
    "get",
    "got",
    "also",
    "some",
    "any",
    "no",
    "yes",
    "ok",
    "okay",
    "please",
    "thanks",
    "thank",
}

# Lightweight concept blurbs for click-to-explain (MVP)
_CONCEPT_NOTES: dict[str, str] = {
    "python": "Python is a high-level language often used for teaching, data work, and web services.",
    "loop": "A loop repeats a block of code while a condition holds or over a collection.",
    "function": "A function packages logic with a name, parameters, and a return value.",
    "variable": "A variable stores a value in memory with an identifier you can reuse.",
    "list": "A list is an ordered, mutable collection in Python.",
    "dictionary": "A dict maps keys to values for fast lookups.",
    "algorithm": "An algorithm is a precise sequence of steps that transforms input into output.",
    "recursion": "Recursion solves a problem by calling the same function on smaller subproblems.",
    "graph": "A graph is a set of nodes connected by edges; useful for relationships and paths.",
    "websocket": "WebSockets provide a persistent, bidirectional channel for real-time updates.",
    "api": "An API defines how programs communicate, commonly over HTTP or WebSockets.",
    "async": "Asynchronous code waits on I/O without blocking other work.",
    "sql": "SQL is a language for querying and managing relational databases.",
    "database": "A database stores structured data for reliable querying and persistence.",
    "jwt": "JWTs are compact, signed tokens commonly used for stateless authentication.",
    "oauth": "OAuth is a delegated authorization framework for third-party access.",
    "react": "React builds UIs from components that re-render when state changes.",
    "fastapi": "FastAPI is a modern Python web framework with automatic OpenAPI docs.",
    "monaco": "Monaco is the browser editor that powers VS Code.",
    "tensor": "A tensor generalizes scalars, vectors, and matrices in numeric computing.",
    "derivative": "A derivative measures how a function changes as its input changes.",
    "integral": "An integral accumulates a quantity over a range; inverse idea to derivatives.",
    "probability": "Probability quantifies uncertainty on a scale from 0 to 1.",
    "statistics": "Statistics summarizes data and quantifies uncertainty in conclusions.",
}


def extract_graph_from_text(text: str, max_nodes: int = 24) -> dict[str, Any]:
    """
    Build a simple co-occurrence graph from token order.
    Returns react-flow friendly nodes/edges payloads.
    """
    raw = re.findall(r"[A-Za-z][A-Za-z0-9_\-]{1,32}", text.lower())
    tokens = [t for t in raw if t not in _STOP and len(t) > 2]
    if not tokens:
        return {"nodes": [], "edges": []}

    seen: list[str] = []
    for t in tokens:
        if t not in seen:
            seen.append(t)
        if len(seen) >= max_nodes:
            break

    nodes: list[dict[str, Any]] = []
    id_by_label: dict[str, str] = {}
    for label in seen:
        nid = str(uuid.uuid4())
        id_by_label[label] = nid
        nodes.append(
            {
                "id": nid,
                "data": {
                    "label": label,
                    "explanation": _CONCEPT_NOTES.get(label, f"“{label}” appeared in the discussion. Add notes together to deepen the anchor."),
                },
                "position": {"x": 0, "y": 0},
            }
        )

    edges: list[dict[str, Any]] = []
    for a, b in zip(seen, seen[1:]):
        edges.append(
            {
                "id": f"{id_by_label[a]}-{id_by_label[b]}",
                "source": id_by_label[a],
                "target": id_by_label[b],
                "animated": True,
            }
        )

    return {"nodes": nodes, "edges": edges}
