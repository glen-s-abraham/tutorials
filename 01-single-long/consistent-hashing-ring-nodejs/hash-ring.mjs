import { createHash } from 'node:crypto';

export function hash32(input) {
  return createHash('sha256').update(String(input)).digest().readUInt32BE(0);
}

export class ModuloRouter {
  constructor(nodes = []) {
    this.nodes = [...nodes];
  }

  addNode(nodeId) {
    if (!this.nodes.includes(nodeId)) {
      this.nodes.push(nodeId);
    }
  }

  removeNode(nodeId) {
    this.nodes = this.nodes.filter((id) => id !== nodeId);
  }

  getNode(key) {
    if (this.nodes.length === 0) {
      throw new Error('No cache nodes registered');
    }
    const index = hash32(key) % this.nodes.length;
    return this.nodes[index];
  }
}

export class ConsistentHashRing {
  constructor({ virtualNodes = 150 } = {}) {
    if (!Number.isInteger(virtualNodes) || virtualNodes <= 0) {
      throw new RangeError('virtualNodes must be a positive integer');
    }
    this.virtualNodes = virtualNodes;
    this.ring = new Map();
    this.sortedHashes = [];
    this.nodeWeights = new Map();
  }

  addNode(nodeId, weight = 1) {
    if (!Number.isInteger(weight) || weight <= 0) {
      throw new RangeError('weight must be a positive integer');
    }
    if (this.nodeWeights.has(nodeId)) {
      this.removeNode(nodeId);
    }

    const totalVnodes = this.virtualNodes * weight;
    this.nodeWeights.set(nodeId, weight);

    for (let i = 0; i < totalVnodes; i += 1) {
      const hash = hash32(`${nodeId}#vn${i}`);
      if (!this.ring.has(hash)) {
        this.ring.set(hash, nodeId);
        this.sortedHashes.push(hash);
      }
    }

    this.sortedHashes.sort((a, b) => a - b);
  }

  removeNode(nodeId) {
    const weight = this.nodeWeights.get(nodeId);
    if (!weight) {
      return false;
    }

    const totalVnodes = this.virtualNodes * weight;
    for (let i = 0; i < totalVnodes; i += 1) {
      const hash = hash32(`${nodeId}#vn${i}`);
      if (this.ring.get(hash) === nodeId) {
        this.ring.delete(hash);
      }
    }

    this.nodeWeights.delete(nodeId);
    this.sortedHashes = Array.from(this.ring.keys()).sort((a, b) => a - b);
    return true;
  }

  getNode(key) {
    if (this.sortedHashes.length === 0) {
      throw new Error('Hash ring is empty');
    }

    const target = hash32(key);
    let low = 0;
    let high = this.sortedHashes.length;

    while (low < high) {
      const mid = (low + high) >>> 1;
      if (this.sortedHashes[mid] < target) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }

    const ringIndex = low === this.sortedHashes.length ? 0 : low;
    return this.ring.get(this.sortedHashes[ringIndex]);
  }
}
