# Architecture

```text
Browser (React + Monaco)
    │ same-origin POST /api/run
FastAPI ── serves dist/ or receives Vite proxy requests
    │ bounded stdin/stdout via Docker CLI
Disposable runner
    ├─ iverilog -g2012 -Wall -s tb
    └─ vvp -N → simulation log and wave.vcd
```

## Data flow

1. The browser keeps separate design and bench strings. Monaco loads its worker locally. The built-in examples and ANSI template generator live in src/logic.ts. Templates drive either successive input patterns or clock edges.
2. The browser sends JSON with design and bench fields and the X-SiliconLab header set to 1. The API adds a line directive so bench diagnostics refer to testbench.sv. The design is source.sv.
3. The shell inside the worker compiles a fixed top named tb and only launches vvp after successful compilation. The runner returns a stage followed by three base64 lines to separate compiler output, runtime output and VCD. No source is interpolated into shell code. See [security](SECURITY.md).
4. FastAPI validates framing, decodes output and reports status ok, compile or runtime. A simulator ERROR or FATAL line counts as failure even with exit code zero. Request and infrastructure failures use HTTP errors.
5. The browser renders the simulator output. Truth table rows come from SL_ROW displays in a separate generated bench. Its results replace the current trace without replacing the editable bench. Exports include the actual simulated sources.

## Scope

The viewer reads Icarus-style digital scalar and binary vector changes, deduplicating aliases by identifier. It displays up to 64 signals and 30,000 transitions. Values are padded to at most 256 bits. Real numbers, arbitrary VCD dialects, full hierarchical navigation and large trace streaming are outside this MVP. Zoom changes the horizontal scale. The cursor selects the last value at or before the chosen tick.

The generator recognizes simple ports, not full SystemVerilog grammar. Parameterized headers, interfaces and complex clocks require a handwritten bench. There is no persistent project storage, dependency download in jobs, external file import or database.

## Windows host

The batch entry points use a dedicated Windows Python environment. Setup builds the editor in an isolated Node build stage and exports only dist. The Debian runner build and host Linux build share runner/stage.sh. Both produce a scratch image with the same entry point and non-root user. Startup checks the Docker engine, reserves the local socket, tests the simulator and waits for Uvicorn readiness before requesting the default browser. The original WSL path remains available separately.
