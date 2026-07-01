export function collectNodesByType(node, type, acc = []) {
  if (!node) return acc;
  if (node.type === type) acc.push(node);
  if (node.children) {
    for (const c of node.children) collectNodesByType(c, type, acc);
  }
  return acc;
}

export function findNode(node, id) {
  if (!node) return null;
  if (node.id === id) return node;
  if (node.children) {
    for (const c of node.children) {
      const found = findNode(c, id);
      if (found) return found;
    }
  }
  return null;
}

export function findParent(node, childId) {
  if (!node?.children) return null;
  for (const c of node.children) {
    if (c.id === childId) return node;
    const found = findParent(c, childId);
    if (found) return found;
  }
  return null;
}

export function removeNode(node, id) {
  if (!node?.children) return;
  const idx = node.children.findIndex((c) => c.id === id);
  if (idx >= 0) {
    node.children.splice(idx, 1);
    return;
  }
  node.children.forEach((c) => removeNode(c, id));
}

export function insertAt(node, id, child, index) {
  const p = id === node.id ? node : findNode(node, id);
  if (!p) return false;
  if (!p.children) p.children = [];
  p.children.splice(Math.min(index, p.children.length), 0, child);
  return true;
}

export function moveNode(root, nodeId, newParentId, insertIndex) {
  const node = findNode(root, nodeId);
  const oldParent = findParent(root, nodeId);
  if (!node || !oldParent) return false;
  const oldIdx = oldParent.children.findIndex((c) => c.id === nodeId);
  if (oldIdx < 0) return false;
  const [moved] = oldParent.children.splice(oldIdx, 1);
  moved.parentId = newParentId;
  return insertAt(root, newParentId, moved, insertIndex);
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function cloneNode(node) {
  const cloned = JSON.parse(JSON.stringify(node));
  const idMap = {};
  function assignNewIds(n, prefix) {
    const newId = generateId(prefix);
    idMap[n.id] = newId;
    n.id = newId;
    n.parentId = n.parentId ? (idMap[n.parentId] ?? n.parentId) : undefined;
    if (n.children) n.children.forEach((c, i) => assignNewIds(c, c.type === 'section' ? 'section' : 'field'));
    return n;
  }
  const prefix = node.type === 'section' ? 'section' : 'field';
  assignNewIds(cloned, prefix);
  if (cloned.name && !cloned.name.includes('.')) cloned.name = `field_${cloned.id.slice(-6)}`;
  return cloned;
}
