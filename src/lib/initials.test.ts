import assert from "node:assert/strict";
import { test } from "node:test";
import { initials } from "./initials.ts";

test("one word uses its first two letters", () => {
  assert.equal(initials("Alice"), "AL");
  assert.equal(initials("DSS"), "DS");
  assert.equal(initials("X"), "X");
});

test("several words use the first and last initials", () => {
  assert.equal(initials("Anna Olsen"), "AO");
  assert.equal(initials("  mary  jane watson "), "MW");
});

test("accents, emoji and empty names don't break", () => {
  assert.equal(initials("élodie"), "ÉL");
  assert.equal(initials("🎲 Dan"), "🎲D");
  assert.equal(initials("  "), "");
});
