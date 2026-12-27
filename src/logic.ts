export const examples = [
  [
    "Full adder",
    "full_adder",
    "input wire a, b, cin, output wire sum, cout",
    `  // Sum and carry for three single-bit inputs
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (b & cin) | (a & cin);`,
  ],
  [
    "Half adder",
    "half_adder",
    "input a, b, output sum, carry",
    "  assign sum = a ^ b;\n  assign carry = a & b;",
  ],
  [
    "Logic gates",
    "gates",
    "input a, b, output y_and, y_or, y_xor, y_not",
    "  assign y_and = a & b;\n  assign y_or = a | b;\n  assign y_xor = a ^ b;\n  assign y_not = ~a;",
  ],
  [
    "4:1 Multiplexer",
    "mux",
    "input [3:0] data, input [1:0] sel, output y",
    "  assign y = data[sel];",
  ],
  [
    "2:4 Decoder",
    "decoder",
    "input [1:0] addr, output [3:0] y",
    "  assign y = 4'b0001 << addr;",
  ],
  [
    "4-bit ALU",
    "alu",
    "input [3:0] a, b, input [1:0] op, output [3:0] y",
    "  assign y = op == 0 ? a + b :\n             op == 1 ? a - b :\n             op == 2 ? a & b : a | b;",
  ],
  [
    "D flip-flop",
    "dff",
    "input clk, reset, d, output reg q",
    "  always @(posedge clk)\n    q <= reset ? 0 : d;",
  ],
  [
    "4-bit Counter",
    "counter",
    "input clk, reset, output reg [3:0] count",
    "  always @(posedge clk)\n    count <= reset ? 0 : count + 1;",
  ],
  [
    "Shift register",
    "shift_reg",
    "input clk, reset, d, output reg [3:0] q",
    "  always @(posedge clk)\n    q <= reset ? 0 : {q[2:0], d};",
  ],
  [
    "Sequence FSM",
    "sequence_fsm",
    "input clk, reset, d, output reg match",
    `  // Detect the sequence 10
  reg seen_one;
  always @(posedge clk) begin
    seen_one <= reset ? 0 : d;
    match <= !reset && seen_one && !d;
  end`,
  ],
].map(([label, name, ports, body]) => ({
  label,
  name,
  source:
    "`timescale 1ns/1ns\n\nmodule " +
    name +
    " (\n  " +
    ports.replaceAll(/, (?=input|output)/g, ",\n  ") +
    "\n);\n\n" +
    body +
    "\n\nendmodule\n",
}));

export function template(source: string, table = false) {
  const header = source
    .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "")
    .match(/\bmodule\s+(\w+)\s*\(([^()]*)\)\s*;/);
  const fail = (): never => {
    throw Error(
      "Use ANSI input/output ports with numeric widths and 1–10 input bits.",
    );
  };
  if (!header) return fail();
  let input = false,
    width = "",
    bits = 0;
  const ports = header[2].split(",").map((s, i) => {
    const m = s
      .trim()
      .match(
        /^(?:(input|output)\s+(?:(?:wire|reg|logic)\s+)?(\[\s*(\d+)\s*:\s*(\d+)\s*\])?\s*)?([a-zA-Z_]\w*)$/,
      );
    if (!m || (!i && !m[1])) return fail();
    if (m[1]) {
      input = m[1] === "input";
      width = m[2] || "";
    }
    if (input)
      bits += width
        ? Math.abs(
            +width.split(":")[0].slice(1) - +width.split(":")[1].slice(0, -1),
          ) + 1
        : 1;
    return { input, width, name: m[5] };
  });
  if (!(bits >= 1 && bits <= 10)) return fail();
  const inputs = ports.filter((p) => p.input).map((p) => p.name);
  const clock = inputs.includes("clk");
  if (
    table &&
    (clock || /\b(always_ff|posedge|negedge|always_latch)\b/.test(source))
  )
    throw Error("Truth tables require combinational logic.");
  const names = ports.map((p) => p.name);
  const drive = inputs.filter((n) => n !== "clk" && n !== "reset");
  const reset = inputs.includes("reset");
  const steps = clock
    ? `    clk = 0;
    repeat (20) begin
      ${reset ? "reset = (sl_i == 0);" : ""}
      ${drive.length ? "{" + drive.join(", ") + "} = sl_i;" : ""}
      #5 clk = 1;
      #5 clk = 0;
      sl_i = sl_i + 1;
    end`
    : `    repeat (${2 ** bits}) begin
      {${inputs.join(", ")}} = sl_i;
      #10;
      $display("SL_ROW ${names.map(() => "%b").join(" ")}", ${names.join(", ")});
      sl_i = sl_i + 1;
    end`;
  return {
    names,
    inputs,
    inputBits: bits,
    bench:
      "\x60timescale 1ns/1ns\n" +
      `module tb;
${ports.map((p) => "  " + (p.input ? "reg " : "wire ") + (p.width ? p.width + " " : "") + p.name + ";").join("\n")}
  integer sl_i;
  ${header[1]} dut (${names.map((n) => "." + n + "(" + n + ")").join(", ")});

  initial begin
    $dumpfile("wave.vcd");
    $dumpvars(1, tb);
    sl_i = 0;
${steps}
    $finish;
  end
endmodule
`,
  };
}

// Simulator output also contains arbitrary user $display messages. Only export
// complete, ordered digital vectors from the exhaustive testbench.
export function truthRows(log: string, spec: ReturnType<typeof template>) {
  const rows = log
    .split(/\r?\n/)
    .filter((line) => line.startsWith("SL_ROW "))
    .map((line) => line.slice(7).split(" "));
  const inputColumns = spec.inputs.map((name) => spec.names.indexOf(name));
  if (
    rows.length !== 2 ** spec.inputBits ||
    rows.some(
      (row, i) =>
        row.length !== spec.names.length ||
        row.some((cell) => !/^[01xz]+$/i.test(cell)) ||
        inputColumns.map((column) => row[column]).join("") !==
          i.toString(2).padStart(spec.inputBits, "0"),
    )
  ) {
    throw Error(
      "Incomplete or invalid truth table. Check for early $finish calls or extra SL_ROW messages.",
    );
  }
  return rows;
}

export type Trace = {
  name: string;
  id: string;
  width: number;
  values: [number, string][];
};
export function parseVcd(raw: string) {
  const signals: Trace[] = [],
    ids = new Map<string, Trace>();
  let time = 0,
    end = 0,
    skipped = false,
    events = 0;
  for (const line of raw.split("\n")) {
    const fields = line.trim().split(/\s+/);
    const first = fields[0];
    if (first === "$var") {
      if (fields[2] === "32" && fields[4] === "sl_i") continue;
      if (ids.has(fields[3])) continue;
      if (signals.length >= 64) {
        skipped = true;
        continue;
      }
      const t: Trace = {
        id: fields[3],
        name: fields[4],
        width: Math.min(256, Number(fields[2]) || 1),
        values: [],
      };
      signals.push(t);
      ids.set(t.id, t);
    } else if (/^#\d+$/.test(first)) {
      const next = Number(first.slice(1));
      if (!Number.isSafeInteger(next) || next < time) {
        skipped = true;
        break;
      }
      time = next;
      end = Math.max(time, end);
    } else if (/^[01xzBb]/i.test(first)) {
      const bus = /^b/i.test(first),
        t = ids.get(bus ? fields[1] : first.slice(1));
      if (t) {
        if (++events > 30000) {
          skipped = true;
          break;
        }
        const v = bus ? first.slice(1) : first[0];
        t.values.push([
          time,
          v.padStart(t.width, /[xz]/i.test(v[0]) ? v[0] : "0"),
        ]);
      }
    }
  }
  return {
    signals,
    end: Math.max(end, 1),
    unit: raw.match(/\$timescale\s*(\d+\s*\w+)/)?.[1] || "ticks",
    skipped,
  };
}

export function convert(value: string, base: number) {
  if (
    !value ||
    value.length > 256 ||
    !new RegExp(
      base === 2 ? "^[01]+$" : base === 10 ? "^[0-9]+$" : "^[0-9a-f]+$",
      "i",
    ).test(value)
  )
    return null;
  const n = BigInt((base === 2 ? "0b" : base === 16 ? "0x" : "") + value);
  return [2, 10, 16].map((b) => n.toString(b).toUpperCase());
}
