import { test } from "node:test";
import assert from "node:assert/strict";
import {
  examples,
  template,
  convert,
  truthRows,
  parseVcd,
} from "../src/logic.ts";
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
test("truth tables reject truncated, duplicate and non-digital CSV rows", () => {
  const spec = template(
    "module demo(input a, output y); assign y=~a; endmodule",
    true,
  );
  const first = "SL_ROW 0 1\n";
  assert.deepEqual(truthRows(first + "SL_ROW 1 0\n", spec), [
    ["0", "1"],
    ["1", "0"],
  ]);
  for (const tail of [
    "",
    first,
    "SL_ROW 1 =A1",
    "SL_ROW 1 0 1",
    "SL_ROW 1 0,1",
  ]) {
    assert.throws(() => truthRows(first + tail, spec));
  }
});
test("truth tables respect bus widths and mixed port order", () => {
  const spec = template(
    "module demo(output y, input [1:0] a); endmodule",
    true,
  );
  assert.equal(
    truthRows("SL_ROW x 00\nSL_ROW 1 01\nSL_ROW 0 10\nSL_ROW z 11", spec)
      .length,
    4,
  );
});
test("VCD marks non-monotonic or unsafe timestamps as partial", () => {
  for (const time of ["1", "99999999999999999999"]) {
    const trace = parseVcd("#2\n#" + time);
    assert.equal(trace.skipped, true);
    assert.equal(trace.end, 2);
  }
});
