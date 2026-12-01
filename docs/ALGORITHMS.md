# Routing algorithms

The graph is an adjacency list derived from dataset pathways. Dijkstra uses a min-priority queue and nonnegative edge costs to find the minimum accumulated cost. A* uses the same graph and adds a heuristic; because this sample uses schematic coordinates, the heuristic defaults to zero (equivalent to Dijkstra) unless a valid same-layer estimate is available. This preserves optimality without pretending schematic coordinates are meters.

Edges are filtered before search for closures and preferences such as avoiding stairs. An unverified access claim is not promoted to verified accessibility. Route length is the sum of pathway meters; estimated walking time is a transparent configurable pace estimate. After search, the navigation service concatenates each traversed edge's stored geometry in travel order (reversing geometry when traversing an edge in reverse). The SVG map draws that sequence; it does not invent a line between building centers.
