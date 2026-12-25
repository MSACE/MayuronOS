import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { synthesize3DArchitectureForPrompt } from "./spatial-architecture-synthesizer.ts";

describe("Spatial Architecture Synthesizer", () => {
  it("synthesizes a domain-specific Event Loop model when prompted", () => {
    const arch = synthesize3DArchitectureForPrompt("Explain the JavaScript event loop");
    assert.equal(arch.visualArchetype, "runtime-stack");
    assert.equal(arch.nodes.length, 4);
    assert.equal(arch.conduits.length, 3);
    assert.ok(arch.nodes[0].learning?.checkQuestion);
  });

  it("selects appropriate visual archetypes by technical domain", () => {
    assert.equal(
      synthesize3DArchitectureForPrompt("Transformer self-attention mechanism").visualArchetype,
      "neural-matrix"
    );
    assert.equal(
      synthesize3DArchitectureForPrompt("Raft consensus leader election").visualArchetype,
      "blockchain-dag"
    );
    assert.equal(
      synthesize3DArchitectureForPrompt("PostgreSQL and Redis cluster").visualArchetype,
      "datacenter-cluster"
    );
  });
});
