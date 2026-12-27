import { test } from "node:test";
import assert from "node:assert/strict";
import { examples, template, convert, parseVcd } from "../src/logic.ts";
test("templates cover all examples", () => {
  for (const e of examples)
    assert.ok(template(e.source).bench.includes(e.name + " dut"));
  assert.throws(() => template(examples.at(-1).source, true));
  assert.throws(() => template("module x(input [16:0] data);"));
});
test("unsigned conversion", () => {
  assert.deepEqual(convert("ff", 16), ["11111111", "255", "FF"]);
  assert.equal(convert("2", 2), null);
});
test("VCD scalar and vector", () => {
  const v = parseVcd(
    "$var wire 1 ! a $end\n$var wire 2 % b $end\n#0\nx!\n#10\nb10 %\n1!",
  );
  assert.equal(v.end, 10);
  assert.deepEqual(v.signals[1].values, [[10, "10"]]);
  assert.equal(v.signals[0].values[0][1], "x");
});
