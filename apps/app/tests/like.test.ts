import assert from "node:assert/strict";
import test from "node:test";
import { likeTerm } from "../lib/like";

test("a search term finds exactly what was typed", () => {
  assert.equal(likeTerm("ada"), "%ada%");
  assert.equal(likeTerm("first_last"), "%first\\_last%");
  assert.equal(likeTerm("100%"), "%100\\%%");
  assert.equal(likeTerm("a\\b"), "%a\\\\b%");
});
