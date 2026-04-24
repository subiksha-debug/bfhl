const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ─── PERSONAL DETAILS ──────────────────────────────────────────────────────
// TODO: Replace these with your actual details before submitting
const USER_ID = "subiksha";
const EMAIL_ID = "sb8783@srmist.edu.in";
const COLLEGE_ROLL_NUMBER = "RA2311056010225";
// ────────────────────────────────────────────────────────────────────────────

/**
 * Validates a single entry.
 * Returns trimmed string if valid, null if invalid.
 */
function validateEntry(entry) {
  if (typeof entry !== "string") return null;
  const trimmed = entry.trim();
  // Must match exactly X->Y where X and Y are single uppercase letters
  const pattern = /^([A-Z])->([A-Z])$/;
  const match = trimmed.match(pattern);
  if (!match) return null;
  // Self-loop is invalid
  if (match[1] === match[2]) return null;
  return trimmed;
}

/**
 * Builds trees / detects cycles from valid, de-duped edges.
 * Returns an array of hierarchy objects.
 */
function buildHierarchies(edges) {
  if (edges.length === 0) return [];

  // Track parent→children adjacency (first-encountered parent wins for each child)
  const children = {}; // node -> [child, child, ...]
  const parentOf = {};  // child -> parent (first encountered wins)
  const allNodes = new Set();

  for (const edge of edges) {
    const [parent, child] = edge.split("->"); // already validated as X->Y
    allNodes.add(parent);
    allNodes.add(child);

    if (!children[parent]) children[parent] = [];
    if (!children[child]) children[child] = [];

    // Multi-parent: first encountered parent wins; subsequent are silently discarded
    if (parentOf[child] === undefined) {
      parentOf[child] = parent;
      children[parent].push(child);
    }
    // else: discard this edge silently
  }

  // Find roots: nodes that never appear as a child
  const roots = [...allNodes].filter((n) => parentOf[n] === undefined);

  // Group nodes by connected component (using union-find or BFS on undirected)
  const component = {}; // node -> componentId
  const componentNodes = {}; // componentId -> Set of nodes

  function findComponent(start, id) {
    const queue = [start];
    while (queue.length) {
      const node = queue.shift();
      if (component[node] !== undefined) continue;
      component[node] = id;
      if (!componentNodes[id]) componentNodes[id] = new Set();
      componentNodes[id].add(node);
      // traverse via children
      for (const ch of (children[node] || [])) queue.push(ch);
      // traverse upward via parent
      if (parentOf[node] !== undefined) queue.push(parentOf[node]);
    }
  }

  let compId = 0;
  for (const node of allNodes) {
    if (component[node] === undefined) {
      findComponent(node, compId++);
    }
  }

  // Detect cycle inside a component using DFS
  function hasCycle(compNodes) {
    const visited = new Set();
    const inStack = new Set();

    function dfs(node) {
      visited.add(node);
      inStack.add(node);
      for (const ch of (children[node] || [])) {
        if (!visited.has(ch)) {
          if (dfs(ch)) return true;
        } else if (inStack.has(ch)) {
          return true;
        }
      }
      inStack.delete(node);
      return false;
    }

    for (const node of compNodes) {
      if (!visited.has(node)) {
        if (dfs(node)) return true;
      }
    }
    return false;
  }

  // Build nested tree object recursively
  function buildTree(node) {
    const obj = {};
    const childList = children[node] || [];
    // Sort children lexicographically for deterministic output
    const sorted = [...childList].sort();
    for (const ch of sorted) {
      obj[ch] = buildTree(ch);
    }
    return obj;
  }

  // Calculate max depth (number of nodes on longest root-to-leaf path)
  function calcDepth(node) {
    const childList = children[node] || [];
    if (childList.length === 0) return 1;
    return 1 + Math.max(...childList.map(calcDepth));
  }

  const hierarchies = [];

  // Process each component
  const processedComps = new Set();
  for (let id = 0; id < compId; id++) {
    if (processedComps.has(id)) continue;
    processedComps.add(id);

    const compNodes = componentNodes[id];
    const cycle = hasCycle(compNodes);

    // Find root(s) for this component
    const compRoots = [...compNodes].filter((n) => parentOf[n] === undefined);

    if (cycle) {
      // For pure cycles or cyclic groups, pick lex-smallest node as root
      const root =
        compRoots.length > 0
          ? [...compRoots].sort()[0]
          : [...compNodes].sort()[0];
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true,
      });
    } else {
      // Non-cyclic: there may be one or more roots per component
      // (in practice with multi-parent handling, each component has exactly one root)
      const sortedRoots = compRoots.sort();
      for (const root of sortedRoots) {
        const tree = { [root]: buildTree(root) };
        const depth = calcDepth(root);
        hierarchies.push({ root, tree, depth });
      }
    }
  }

  // Sort hierarchies: non-cyclic first by depth desc, then lex; cyclic last
  hierarchies.sort((a, b) => {
    if (a.has_cycle && !b.has_cycle) return 1;
    if (!a.has_cycle && b.has_cycle) return -1;
    if (!a.has_cycle && !b.has_cycle) {
      if (b.depth !== a.depth) return b.depth - a.depth;
      return a.root.localeCompare(b.root);
    }
    return a.root.localeCompare(b.root);
  });

  return hierarchies;
}

/**
 * Builds summary object from hierarchies array.
 */
function buildSummary(hierarchies) {
  const nonCyclic = hierarchies.filter((h) => !h.has_cycle);
  const cyclic = hierarchies.filter((h) => h.has_cycle);

  let largestRoot = "";
  let maxDepth = -1;
  for (const h of nonCyclic) {
    if (
      h.depth > maxDepth ||
      (h.depth === maxDepth && h.root < largestRoot)
    ) {
      maxDepth = h.depth;
      largestRoot = h.root;
    }
  }

  return {
    total_trees: nonCyclic.length,
    total_cycles: cyclic.length,
    largest_tree_root: largestRoot,
  };
}

// ─── POST /bfhl ─────────────────────────────────────────────────────────────
app.post("/bfhl", (req, res) => {
  try {
    const { data } = req.body;

    if (!Array.isArray(data)) {
      return res.status(400).json({ error: "data must be an array" });
    }

    const invalidEntries = [];
    const duplicateEdges = [];
    const validEdges = [];
    const seenEdges = new Set();

    for (const entry of data) {
      const valid = validateEntry(entry);
      if (valid === null) {
        // Push original (trimmed) entry to invalid_entries
        invalidEntries.push(typeof entry === "string" ? entry.trim() : String(entry));
      } else {
        if (seenEdges.has(valid)) {
          // Only push to duplicate_edges once regardless of repetitions
          if (!duplicateEdges.includes(valid)) {
            duplicateEdges.push(valid);
          }
        } else {
          seenEdges.add(valid);
          validEdges.push(valid);
        }
      }
    }

    const hierarchies = buildHierarchies(validEdges);
    const summary = buildSummary(hierarchies);

    return res.status(200).json({
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: COLLEGE_ROLL_NUMBER,
      hierarchies,
      invalid_entries: invalidEntries,
      duplicate_edges: duplicateEdges,
      summary,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Health check
app.get("/", (req, res) => res.json({ status: "ok", route: "POST /bfhl" }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`BFHL API running on port ${PORT}`));
