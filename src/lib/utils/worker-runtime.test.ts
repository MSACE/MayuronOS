import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { executeRedisCliLocally } from "./worker-runtime.ts";

describe("In-Memory Redis 7.2 CLI Interpreter", () => {
  it("handles SET, GET, INCR, OBJECT ENCODING, and MEMORY USAGE", () => {
    const res = executeRedisCliLocally(`
      SET user:1 "Alice"
      GET user:1
      OBJECT ENCODING user:1
      MEMORY USAGE user:1
      SET counter 41
      INCR counter
      OBJECT ENCODING counter
    `);

    assert.equal(res.exitCode, 0);
    assert.match(res.output, /"Alice"/);
    assert.match(res.output, /"embstr"/);
    assert.match(res.output, /\(integer\) 42/);
    assert.match(res.output, /"int"/);
  });

  it("handles Hashes, Lists, and Sorted Sets (ZADD/ZRANGE WITHSCORES)", () => {
    const res = executeRedisCliLocally(`
      HSET profile:1 name "Bob" role "Engineer"
      HGET profile:1 role
      RPUSH jobs "email" "resize"
      LPOP jobs
      ZADD board 100 "p1"
      ZADD board 250 "p2"
      ZRANGE board 0 -1 WITHSCORES
    `);

    assert.equal(res.exitCode, 0);
    assert.match(res.output, /"Engineer"/);
    assert.match(res.output, /"email"/);
    assert.match(res.output, /"p1"[\s\S]*"100"[\s\S]*"p2"[\s\S]*"250"/);
  });

  it("supports DEL, EXISTS, EXPIRE, TTL, and FLUSHALL", () => {
    const res = executeRedisCliLocally(`
      SET session:abc "active"
      EXPIRE session:abc 60
      TTL session:abc
      EXISTS session:abc
      DEL session:abc
      TTL session:abc
      FLUSHALL
      KEYS *
    `);

    assert.equal(res.exitCode, 0);
    assert.match(res.output, /\(integer\) 60/);
    assert.match(res.output, /\(integer\) -2/);
    assert.match(res.output, /\(empty array\)/);
  });
});
