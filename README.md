<p align="center"><img src="public/siliconlab.svg" alt="SiliconLab" width="88"></p>

# SiliconLab · v0.1.0

Write a Verilog module, run it against a testbench, and inspect the signal transitions in one local workbench. SiliconLab uses **Icarus Verilog** for compilation and simulation. The editor, console, waveform viewer and digital logic tools run in your browser.

[Install on Windows](WINDOWS.md) · [Install on Linux](#linux) · [Try a circuit](#try-a-circuit) · [Architecture](ARCHITECTURE.md) · [Release notes](RELEASE.md)

> **Local use with trusted HDL only.** Keep the server on loopback. Do not expose it as a public code execution service. See [security and resource limits](SECURITY.md).

## What you can do

| Tool | Use |
| --- | --- |
| Editor | Edit the design and testbench in separate Monaco tabs with Verilog highlighting, search, dark and light themes. |
| Simulator | Compile with Icarus in SystemVerilog 2012 mode. Inspect diagnostics, runtime errors and display output in the console. |
| Waveforms | Zoom, scroll, drag the cursor or use the arrow keys to inspect digital signals and buses at a point in time. |
| Logic tools | Generate a bench for simple modules, simulate a combinational truth table, or convert unsigned binary, decimal and hexadecimal values. |
| Examples | Start with logic gates, half and full adders, a multiplexer, decoder, ALU, D flip-flop, counter, shift register or sequence detector. |
| Downloads | Save simulation JSON with both sources, logs and VCD, the raw VCD file, or a truth table as CSV. |

## Installation

### Windows

1. [Download the development ZIP](https://github.com/RajputDhruv444/siliconlab/archive/refs/heads/dev/siliconlab-mvp.zip) and choose **Extract All**. For a published version, use the [release downloads](https://github.com/RajputDhruv444/siliconlab/releases).
2. Double-click **setup.bat**. Follow the prompts for Python and Docker Desktop. Start Docker Desktop in Linux container mode and rerun setup after any required restart.
3. Once setup completes, double-click **start.bat**. The launcher checks the simulator before opening the browser. Leave the terminal open and press Ctrl+C to stop.

The Windows server runs natively. Docker supplies the Linux toolchain, so you can skip installing Ubuntu, Node.js and Icarus on Windows. See [the Windows guide](WINDOWS.md) for Windows 10 support limits, WSL 2, Hyper-V and troubleshooting.

### Linux

Use Debian 13 or Ubuntu 24.04 x86-64 with Python 3.11+, Docker Engine and Icarus 12. Prefer rootless Docker with cgroup v2 delegation. Run commands as your regular user from the extracted repository. Setup uses Linux Node 24 when available or the official Node 24 Docker image.

```bash
sudo apt update
sudo apt install -y curl python3-venv iverilog
docker info
bash scripts/local.sh setup
bash scripts/local.sh
```

If `docker info` fails, follow the [Docker Engine installation guide](https://docs.docker.com/engine/install/) and verify daemon access before continuing. Open **http://127.0.0.1:8765/** on the same machine after the launcher reports readiness. On subsequent launches, run only `bash scripts/local.sh`.

## Try a circuit

**Inspect the full adder.** On startup the example runs eight vectors, one every 10 ns. Move the cursor to 35 ns. The inputs are `a=0`, `b=1`, `cin=1`. You should see `sum=0` and `cout=1`. Open **Truth table → Generate table** to inspect all eight combinations.

**Build an XOR gate.** Replace the design tab with this module.

```verilog
`timescale 1ns/1ns
module xor_gate(input wire a, b, output wire y);
  assign y = a ^ b;
endmodule
```

Click **Testbench**, confirm the replacement and select **Run simulation**. The output sequence for inputs 00, 01, 10 and 11 is 0, 1, 1 and 0. Choose **Results** for the JSON download or **wave.vcd** in Console for the waveform.

**Try a sequential circuit.** Select **4-bit Counter** and run the example. Zoom into the first few rising edges. The first edge resets the counter. Later edges increment it until it wraps from 15 to 0.

### Working limits

- Edits live in memory. Export before refreshing or switching examples. A truth-table run uses a separate generated bench and replaces the displayed results.
- Automatic templates support the first simple ANSI module with numeric ranges and up to ten input bits. A port named `clk` selects 20 clock cycles with optional active-high `reset`. Combinational tables sample after 10 ns per vector.
- For custom timing, write a testbench named `tb` with `$dumpfile("wave.vcd");` and `$dumpvars(0, tb);` in an initial block. Include a stopping condition.
- The viewer handles digital scalar and binary vector changes with up to 64 signals and 30,000 transitions. Large jobs are subject to [execution limits](SECURITY.md).

## How it works

```text
React + Monaco  ── same-origin POST /api/run ──▶  FastAPI on loopback
      ▲                                                 │
      │                                       stdin to disposable Docker job
      │                                                 ▼
Waveforms, console, exports ◀── JSON ── logs + VCD ◀── iverilog → vvp
```

FastAPI serves the built frontend, validates requests and runs one job at a time. The non-root runner has no external network or host mounts. Its temporary workspace disappears with the job. The browser parses the returned VCD and renders the trace. See [architecture](ARCHITECTURE.md) for the protocol and design constraints.

## Development and verification

For development, install Linux Node 24 with npm. Run Linux setup first. Stop any server on port 8765 before the launcher tests.

```bash
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
npm ci
npm test
npm run build
python -m pytest -q
```

To edit the UI with hot reload, run `bash scripts/local.sh` and then `npm run dev` in another terminal. Vite forwards API calls to the local server. Rebuild the runner after changing its files.

## Get help or contribute

- [Report a bug](https://github.com/RajputDhruv444/siliconlab/issues/new?template=bug.yml) with the version from **About**, steps to reproduce and a small shareable example.
- [Request a feature](https://github.com/RajputDhruv444/siliconlab/issues/new?template=feature.yml) with a description of the workflow and desired behavior.
- Read [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md) and the [security policy](SECURITY.md). Keep security reports private.

## Licensing

SiliconLab source is [MIT licensed](LICENSE). The build checks npm lockfile license declarations (MIT, ISC, BSD-3-Clause, Apache-2.0) and writes runtime licenses and Monaco notices to `dist/THIRD_PARTY.txt`. Reviewed Python dependencies use permissive licenses including MIT, BSD, Apache and PSF, with MPL-2.0 applying to unchanged files such as certifi in test tooling. Retain applicable notices when distributing dependencies.

Icarus Verilog is a separate GPL-licensed program invoked through the command line. The runner also includes system libraries and utilities under their own terms. This repository distributes build instructions. If redistributing an image or binaries, supply required licenses and corresponding sources under their respective terms. The MIT license covers SiliconLab's own code.
