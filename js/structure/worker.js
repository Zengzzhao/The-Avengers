import { partition } from './fracture.js';
import { analyze } from './graph.js';
for (const count of [9, 15, 24])
  for (let i = 0; i < 3; i++) {
    const seed = count * 789 + i;
    postMessage({ seed, cells: partition(count, seed) });
  }

// Immutable connectivity crosses the worker boundary only once per tower.
const graphs = new Map();
onmessage = ({ data: { id, revision, levels, state, strength, reset, forget } }) => {
  if (reset) return graphs.clear();
  if (forget) return graphs.delete(id);
  if (levels) graphs.set(id, levels);
  const graph = graphs.get(id);
  let i = 0;
  for (const l of graph) {
    l.weight = state[i++];
    for (const n of l.nodes) n.ratio = state[i++];
  }
  postMessage({ id, revision, ...analyze(graph, strength) });
};
