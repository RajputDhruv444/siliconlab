import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  Moon,
  Play,
  Download,
  Cpu,
  Table2,
  Terminal,
  FileCode2,
  Wand2,
  Plus,
  Layers,
  GitFork,
  Workflow,
  Calculator,
  ToggleLeft,
  Timer,
  ArrowRightLeft,
  Waypoints,
  Box,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ChevronDown,
  Menu,
  X,
  SquareFunction,
  BookOpen,
} from "lucide-react";
import { examples, template, convert, truthRows } from "./logic";
import { Editor } from "./Editor";
import { Waves } from "./Waves";
import { version as release } from "../package.json";
import "./style.css";
const icons = [
  Plus,
  Plus,
  GitFork,
  Workflow,
  Layers,
  Calculator,
  ToggleLeft,
  Timer,
  ArrowRightLeft,
  Waypoints,
];
type Result = {
  design: string;
  bench: string;
  status: string;
  compiler: string;
  runtime: string;
  vcd: string;
};
type Table = { names: string[]; inputs: string[]; rows: string[][] };
function Converter() {
  const [base, setBase] = useState(10),
    [value, set] = useState("42");
  const values = convert(value, base);
  return (
    <div className="converter">
      {["Binary", "Decimal", "Hexadecimal"].map((s, i) => (
        <label key={i}>
          {s}
          <input
            spellCheck={false}
            value={base === [2, 10, 16][i] ? value : (values?.[i] ?? "")}
            onChange={(e) => {
              setBase([2, 10, 16][i]);
              set(e.target.value);
            }}
          />
        </label>
      ))}
      {!values && "Enter up to 256 valid unsigned digits."}
    </div>
  );
}
function About() {
  const dialog = useRef<HTMLDialogElement>(null);
  const repo = "https://github.com/RajputDhruv444/siliconlab";
  return (
    <>
      <button
        className="aboutButton"
        title="About SiliconLab"
        onClick={() => dialog.current?.showModal()}
      >
        About · v{release}
      </button>
      <dialog ref={dialog} aria-labelledby="about-title">
        <div className="aboutHeading">
          <img src="/siliconlab.svg" alt="" width="48" height="48" />
          <div>
            <h2 id="about-title">About SiliconLab</h2>
            <strong className="accent">Version {release}</strong>
          </div>
          <div className="space" />
          <button
            aria-label="Close About"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>
          Write Verilog, simulate a circuit with Icarus Verilog, and inspect
          signal changes in your browser. Select an example to start.
        </p>
        <p>
          Simulations run in Docker on this computer. Use trusted code only.
          Download your results before reloading.
        </p>
        <p>© 2026 Dhruv Chauhan · MIT license</p>
        <nav>
          <a href={repo} target="_blank" rel="noreferrer">
            Source code
          </a>
          <a
            href={repo + "/issues/new/choose"}
            target="_blank"
            rel="noreferrer"
          >
            Report a bug or request a feature
          </a>
          <a href="/THIRD_PARTY.txt" target="_blank" rel="noreferrer">
            Dependency licenses
          </a>
        </nav>
      </dialog>
    </>
  );
}

function App() {
  const [index, select] = useState(0),
    [light, theme] = useState(localStorage.theme === "light"),
    [menu, toggle] = useState(false);
  const example = examples[index];
  const [design, setDesign] = useState(example.source),
    [bench, setBench] = useState(() => template(example.source).bench);
  const [file, tab] = useState(0),
    [panel, show] = useState(0),
    [result, save] = useState<Result>(),
    [table, fill] = useState<Table>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [version, bump] = useState(0),
    [dirty, edit] = useState(false);
  function clear() {
    save(undefined);
    fill(undefined);
    warn("");
  }
  function load(i: number) {
    if (busy || (dirty && !confirm("Discard changes and load this example?")))
      return;
    select(i);
    setDesign(examples[i].source);
    setBench(template(examples[i].source).bench);
    edit(false);
    clear();
    tab(0);
    show(0);
    toggle(false);
    bump((v) => v + 1);
  }
  function generate() {
    try {
      const next = template(design).bench;
      if (
        bench !== next &&
        !confirm("Replace the testbench with a generated template?")
      )
        return;
      setBench(next);
      tab(1);
      edit(true);
      clear();
      bump((v) => v + 1);
    } catch (e) {
      warn(String(e));
      show(0);
    }
  }
  async function run(truth = false) {
    if (busy) return;
    clear();
    wait(true);
    show(truth ? 1 : 0);
    try {
      const spec = truth ? template(design, true) : null;
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-SiliconLab": "1" },
        body: JSON.stringify({ design, bench: spec?.bench ?? bench }),
      });
      if (!response.ok)
        throw Error((await response.json()).detail || response.statusText);
      const data: Result = await response.json();
      save({ ...data, design, bench: spec?.bench ?? bench });
      if (data.status !== "ok") show(0);
      else if (spec) {
        const rows = truthRows(data.runtime, spec);
        fill({ ...spec, rows });
      }
    } catch (e) {
      warn(String(e));
      show(0);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  const success = result?.status === "ok",
    failed = error || (result && !success);
  const logs = [result?.compiler, result?.runtime].filter(Boolean).join("\n");
  function download(name: string, text: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    a.download = example.name + name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <main className={light ? "light" : ""}>
      <header>
        <button
          className="mobile"
          title="Examples"
          onClick={() => toggle(!menu)}
        >
          <Menu />
        </button>
        <div className="brand">
          <img src="/siliconlab.svg" alt="" width="32" height="32" />
          Silicon<span>Lab</span>
        </div>
        <div className="crumb">
          <Box />
          Examples <span>/</span> {example.label}
        </div>
        <div className="space" />
        <button
          title="Switch theme"
          onClick={() => {
            localStorage.theme = light ? "dark" : "light";
            theme(!light);
          }}
        >
          {light ? <Moon /> : <Sun />}
        </button>
        <button
          className="outline"
          disabled={!result}
          title="Download simulation results"
          onClick={() => download(".json", JSON.stringify(result, null, 2))}
        >
          <Download />
          <span>Results</span>
        </button>
        <button className="primary" disabled={busy} onClick={() => run()}>
          {busy ? (
            <LoaderCircle className="spin" />
          ) : (
            <Play fill="currentColor" />
          )}
          {busy ? "Running" : "Run"}
          <span> simulation</span>
        </button>
      </header>
      <div className="workspace">
        <aside className={menu ? "open" : ""}>
          <div className="bar">
            <BookOpen /> <strong>Examples</strong>
            <div className="space" />
            <button
              className="mobile"
              title="Close"
              onClick={() => toggle(false)}
            >
              <X />
            </button>
          </div>
          {examples.map((e, i) => {
            const Icon = icons[i];
            return (
              <div key={i}>
                {(i === 0 || i === 6) && (
                  <h4>
                    <ChevronDown />
                    {i ? "Sequential" : "Combinational"}
                  </h4>
                )}
                <button
                  disabled={busy}
                  className={index === i ? "chosen" : ""}
                  onClick={() => load(i)}
                >
                  <Icon />
                  {e.label}
                </button>
              </div>
            );
          })}
          <h4>Tools</h4>
          <button
            onClick={() => {
              show(2);
              toggle(false);
              document.querySelector(".out")?.scrollIntoView();
            }}
          >
            <SquareFunction />
            Base converter
          </button>
        </aside>
        <section className="code panel">
          <div className="tabs">
            {[example.name + ".sv", "testbench.sv"].map((s, i) => (
              <button
                key={s}
                className={file === i ? "active" : ""}
                onClick={() => tab(i)}
              >
                <FileCode2 />
                {s}
              </button>
            ))}
            <div className="space" />
            <button
              disabled={busy}
              className="generate"
              title="Generate testbench from design"
              onClick={generate}
            >
              <Wand2 />
              <span>Testbench</span>
            </button>
          </div>
          <div className="editorBox" inert={busy}>
            <Editor
              key={index + "-" + file + "-" + version}
              light={light}
              text={file ? bench : design}
              change={(t) => {
                (file ? setBench : setDesign)(t);
                clear();
                edit(true);
              }}
            />
          </div>
        </section>
        <section className="out panel">
          <div className="tabs">
            {[Terminal, Table2, SquareFunction].map((Icon, i) => (
              <button
                key={i}
                className={panel === i ? "active" : ""}
                title={["Console", "Truth table", "Base converter"][i]}
                onClick={() => show(i)}
              >
                <Icon />
                {["Console", "Truth table", ""][i]}
              </button>
            ))}
          </div>
          {panel === 2 ? (
            <Converter />
          ) : panel === 1 ? (
            <div className="scroll">
              <div className="actions">
                <button
                  className="outline"
                  disabled={busy}
                  onClick={() => run(true)}
                >
                  Generate table
                </button>
                {table && (
                  <button
                    title="Download CSV"
                    onClick={() =>
                      download(
                        ".csv",
                        [table.names, ...table.rows]
                          .map((r) => r.join(","))
                          .join("\n"),
                      )
                    }
                  >
                    <Download />
                  </button>
                )}
              </div>
              {table ? (
                <table>
                  <thead>
                    <tr>
                      {table.names.map((n) => (
                        <th
                          key={n}
                          className={table.inputs.includes(n) ? "" : "accent"}
                        >
                          {n}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((r, i) => (
                      <tr key={i}>
                        {r.map((v, j) => (
                          <td key={j}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>
                  Run every input combination with a generated bench. For
                  combinational designs up to 10 input bits.
                </p>
              )}
            </div>
          ) : (
            <div className="scroll log">
              <strong className={failed ? "bad" : success ? "accent" : ""}>
                {failed ? (
                  <AlertCircle />
                ) : success ? (
                  <CheckCircle2 />
                ) : (
                  <Terminal />
                )}
                {busy
                  ? "Simulating…"
                  : error
                    ? "Request failed"
                    : success
                      ? "Simulation complete"
                      : result?.status === "compile"
                        ? "Compilation failed"
                        : result
                          ? "Runtime error"
                          : "Ready to simulate"}
              </strong>
              {result && (
                <div className="command">
                  $ iverilog -g2012 -Wall -s tb -o model source.sv
                  {result.status !== "compile" && (
                    <>
                      <br />$ vvp -N model
                    </>
                  )}
                </div>
              )}
              <pre>{error || logs}</pre>
              {result?.vcd && (
                <button
                  className="outline"
                  onClick={() => download(".vcd", result.vcd)}
                >
                  <Download />
                  wave.vcd
                </button>
              )}
            </div>
          )}
        </section>
        <Waves key={index + "-" + busy} raw={result?.vcd ?? ""} />
      </div>
      <footer>
        <Cpu /> Icarus Verilog <About /> <div className="space" /> SystemVerilog{" "}
        <span>UTF-8</span> <span>Spaces: 2</span>
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
