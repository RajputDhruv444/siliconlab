# SiliconLab v0.1.0

SiliconLab's first release brings a Verilog editor, testbench generator, Icarus simulator, waveform viewer and digital logic tools together in a local application. Start with the full adder and explore the ten examples, or write your own module and bench.

## Installation

Extract the source archive. On Windows, run **setup.bat** followed by **start.bat**. On Linux, follow the [installation guide](README.md#linux). The archive contains source and installers. First-time setup needs internet access, Python and Docker with Linux containers. The Windows setup can offer to install missing prerequisites through WinGet.

## Compatibility and limits

- The server is for trusted local designs. Do not publish or forward it as an execution service.
- Windows support depends on Docker Desktop and its supported OS versions. The WSL launcher remains available.
- No persistent project storage. Save results before leaving. Generated benches cover simple ports and up to ten input bits. Use handwritten benches for complex designs.
- Digital waveform rendering and simulation resources are bounded. See [architecture](ARCHITECTURE.md) and [security](SECURITY.md).

## Maintainer checklist before publication

- [ ] Review the development branch against main and confirm the hosted Linux and Windows checks pass for the intended commit.
- [ ] Test a clean Windows installation from the final archive and confirm About shows v0.1.0, the full adder runs, and the waveform and downloads work.
- [ ] Confirm GitHub Issues and private vulnerability reporting are available, then verify the issue forms on the default branch.
- [ ] After approval and merge, create tag v0.1.0 at the reviewed release commit. Verify the source archive contains LICENSE, both batch files, public/siliconlab.svg and the Docker build inputs.
- [ ] Publish the release with the user-facing notes above and a checksum for any uploaded archive. Keep the default source distribution separate from third-party binaries.
