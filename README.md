# SiliconLab

A local Verilog workbench for exploring digital circuits. Edit a design and testbench side by side with the simulator console, inspect transitions in a VCD waveform, and export the results. React and Monaco run in the browser. FastAPI starts a fresh Docker container with Icarus Verilog for each simulation.

**Local development only.** Use trusted HDL on a single-user machine. Keep both servers on loopback. Read [SECURITY.md](SECURITY.md) before running simulations.

## Quick start on Linux

Tested with Debian 13 x86-64, Icarus Verilog 12.0, Node 24, Python 3.12 and rootless Docker. Use a Debian or Ubuntu system with Python 3.11+, Node.js 24 (including npm), and a running [Docker Engine](https://docs.docker.com/engine/install/) accessible to your user. Prefer rootless Docker with cgroup v2 delegation.

From the repository root, install the host tools and build the local runner and web app.

```bash
sudo apt-get update
sudo apt-get install -y iverilog python3-venv
docker info
iverilog -V
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
npm ci
bash runner/build.sh
npm run build
python -m uvicorn server:app --host 127.0.0.1 --port 8765
```

Open **http://127.0.0.1:8765** on the same machine. A full adder runs on first load. The runner image contains the host's Icarus tools and shared libraries. Rebuild it after updating them. If the API reports a runner failure, check `docker info` and `docker image inspect siliconlab-runner:local` as the server user.

In the original SiliconLab cloud workspace, prepend the local tool path before building the image if needed.

```bash
export PATH="/workspace/.siliconlab-tools/usr/bin:$PATH"
```

## Windows with WSL 2

1. Run `wsl --install -d Ubuntu-24.04` in an administrator PowerShell window. Restart if prompted and finish Ubuntu account setup.
2. Install Docker Desktop with Linux containers and enable **Settings → Resources → WSL Integration** for Ubuntu. Alternatively, install Docker Engine inside WSL. Check Docker Desktop licensing for your organization.
3. Open Ubuntu, install Node 24 in Linux, and clone the repository under your Linux home directory. Follow the Linux commands there. Use the Linux Python and Icarus executables.
4. Visit **http://127.0.0.1:8765** in Windows with WSL localhost forwarding enabled. Native Windows execution is unsupported.

## Try a circuit

- Choose a gate, half or full adder, mux, decoder, ALU, D flip-flop, counter, shift register or sequence detector. Edit either source tab and select **Run simulation**.
- **Testbench** generates a new editable bench from the first simple ANSI module header. It supports numeric vector ranges and 1–10 total input bits. A port named `clk` selects 20 clock cycles and `reset` is active high. For other protocols write your own `module tb` and call `$dumpfile("wave.vcd"); $dumpvars(0, tb);`.
- Select **Truth table → Generate table** to run an independent exhaustive bench for a combinational module. Inputs settle for 10 ns per vector. Download CSV from this tab. Check timing and combinational behavior yourself for custom designs.
- Drag the waveform cursor or focus it and use the arrow keys. Zoom and scroll to inspect transitions. Inspect compiler diagnostics and simulator output in **Console**.
- **Results** downloads JSON with both sources used, diagnostics and VCD. The console also exports the raw VCD. Download before switching examples or refreshing. Edits are held in memory.
- **Base converter** translates unsigned integers between binary, decimal and hexadecimal.

## Development and testing

Keep the API running and run `npm run dev` in a second terminal for Vite hot reload. Use the printed loopback URL. Vite proxies API calls to port 8765.

```bash
npm test
npm run build
python -m pytest -q
```

The Python suite needs Docker, the built runner and Node. It exercises all bundled designs, checks the full adder truth table, and tests errors and containment. See [architecture](ARCHITECTURE.md), [contributing](CONTRIBUTING.md) and [changes](CHANGELOG.md).

## Licensing

SiliconLab source is [MIT licensed](LICENSE). The build checks npm lockfile license declarations (MIT, ISC, BSD-3-Clause, Apache-2.0) and writes runtime licenses and Monaco notices to `dist/THIRD_PARTY.txt`. Reviewed Python dependencies use permissive licenses including MIT, BSD, Apache and PSF, with MPL-2.0 applying to unchanged files such as certifi in test tooling. Retain applicable notices when distributing dependencies.

Icarus Verilog is a separate GPL-licensed program invoked through the command line. The runner also includes system libraries and utilities under their own terms. This repository distributes build instructions. If redistributing an image or binaries, supply required licenses and corresponding sources under their respective terms. The MIT license covers SiliconLab's own code.
