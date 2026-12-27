# SiliconLab for Windows

## First installation

1. [Download the SiliconLab ZIP](https://github.com/RajputDhruv444/siliconlab/archive/refs/heads/dev/siliconlab-mvp.zip). Right-click it, choose **Extract All**, and open the extracted folder that contains **setup.bat** and **start.bat**. Use a writable folder on your laptop. Keep the files together.
2. Double-click **setup.bat**. If prompted, press **Y** to install missing Python or Docker Desktop with WinGet. Review any installer or license prompts. If asked to restart, do so. After installing a prerequisite, reopen **setup.bat** to continue.
3. On first use, open **Docker Desktop** from Start. Complete its setup, choose Linux containers and wait for the engine to start. If it requests WSL, follow the steps below. Run **setup.bat** again until you see **Setup complete**. An internet connection is required for setup.
4. Double-click **start.bat**. Leave the console open. The launcher checks Docker, runs a small Icarus simulation and starts the local server. Your default browser opens automatically. Look for **Simulation complete** and a full-adder waveform.

On later visits, double-click **start.bat**. You can create a desktop shortcut to it. Keep the original file in the project folder. Save your simulation results before leaving. Press **Ctrl+C** in the console to stop the app.

## System requirements

Use a supported x64 Windows 11 installation with virtualization enabled. The batch files also target Windows 10 22H2 x64, subject to [Docker Desktop's current Windows requirements and support policy](https://docs.docker.com/desktop/setup/install/windows-install/). Windows 10 Home and Pro reached end of standard support in October 2025. If your system is no longer supported, upgrade to a supported Windows version. Do not install an outdated Docker release to get around the requirements.

Python runs the server directly on Windows. Docker Desktop needs its Linux engine (normally WSL 2, or Hyper-V on eligible editions). No separate Ubuntu distribution, Git, Node.js installation or Windows Verilog compiler is needed for this route. The Docker builds supply Node 24 and Icarus 12. Simulation always uses an isolated Linux container. Run only trusted HDL. See [SECURITY.md](SECURITY.md).

## If something is missing

- **WSL required** — Open PowerShell as administrator and run `wsl --install --no-distribution`. Restart if requested, run `wsl --update`, then start Docker Desktop. If Windows reports virtualization is unavailable, check the device manufacturer's instructions or ask your administrator.
- **WinGet missing** — Install [Python 3.13 x64](https://www.python.org/downloads/windows/) with the launcher and PATH options, then [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/). Run **setup.bat** again. The script recognizes Python 3.11–3.14.
- **Docker unavailable** — Open Docker Desktop, complete any first-run prompts and wait for the engine to start. Check that Linux containers are selected. Retry setup or start.
- **Port busy** — Check for an existing SiliconLab window. Stop that session with Ctrl+C before restarting. Avoid terminating unrelated programs.
- **No browser window** — Wait for **Ready**, then open http://127.0.0.1:8765/ on this laptop. If the launcher closes, open Command Prompt in the extracted folder, run `start.bat` and read the error. Opening the address alone cannot start the server.
- **After an update** — Run **setup.bat** in the updated folder. It keeps Python dependencies in .venv-win and builds the web files into dist. Each fresh extraction needs its own setup.

## Existing Ubuntu/WSL installations

The following alternative keeps the original Linux launcher. Skip it if you used the Windows batch files above.

Use WSL 2 with Ubuntu 24.04 and Docker Desktop running Linux containers. This guide assumes an x64 laptop and a checkout in your Ubuntu home folder. Run only trusted Verilog. The server listens on your laptop's loopback interface.

## One-time setup

1. Open PowerShell as administrator. If Ubuntu-24.04 is already installed under WSL 2, skip this command.

   ```powershell
   wsl --install -d Ubuntu-24.04
   ```

   Restart if requested. Open Ubuntu-24.04 and create your Linux username and password.

2. Install and start [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/). Use the WSL 2 engine. In **Settings → Resources → WSL Integration**, enable **Ubuntu-24.04** and apply the change. Review Docker Desktop's licensing terms for your use.

3. Open **Ubuntu-24.04** from Start and run the following commands. If you already have this branch in ~/siliconlab, skip the clone line. Keep existing work in place.

   ```bash
   sudo apt update
   sudo apt install -y git curl python3-venv iverilog
   cd ~
   git clone --branch dev/siliconlab-mvp https://github.com/RajputDhruv444/siliconlab.git siliconlab
   cd ~/siliconlab
   bash scripts/local.sh setup
   ```

   Wait for **Setup complete**. This creates a Python environment, installs the runtime dependencies, builds the web app with Linux Node 24 or the official Docker Node 24 image, and packages Ubuntu's Icarus Verilog in a local runner image. The initial download requires internet access. Repeat setup after pulling updates.

4. In Windows File Explorer, enter the following path in the address bar.

   ```text
   \\wsl.localhost\Ubuntu-24.04\home
   ```

   Open your Linux username folder, then **siliconlab**. Copy **SiliconLab.cmd** to your Windows desktop. The launcher expects the repository at ~/siliconlab inside Ubuntu-24.04.

## Each time you want to use the IDE

Start Docker Desktop. Double-click **SiliconLab.cmd**. Wait for the message beginning with **Open** and visit **http://127.0.0.1:8765/** in Windows. Keep the launcher window open. Check that the full adder reports **Simulation complete** and shows waveforms. Save any results you need before closing the page. Press Ctrl+C in the launcher window to stop.

You can also start the app from Ubuntu with `bash ~/siliconlab/scripts/local.sh`. If your project is in a different folder, run `bash scripts/local.sh` from that folder.

## If startup fails

- Check `wsl -l -v` in PowerShell for Ubuntu-24.04 and version 2. Check `docker info` in Ubuntu for a running Docker server.
- If the launcher reports a busy port, close the other SiliconLab session. Avoid terminating unrelated services.
- If the page refuses to connect, leave the launcher open and run `curl -I http://127.0.0.1:8765/` in a second Ubuntu terminal. If that returns 200, check WSL localhost forwarding. Save your WSL work before restarting WSL and Docker Desktop. Keep the firewall enabled.
- If setup reports an incompatible .venv, use a Linux checkout in your Ubuntu home folder with its own virtual environment. Keep any existing Windows environment intact.

## Troubleshooting checklist

| Symptom | What to check |
| --- | --- |
| The ZIP opens but setup cannot find scripts | Use **Extract All** first. Choose a short, writable local path such as a folder under Documents. Run setup from the folder containing both batch files. |
| Python opens the Microsoft Store | Run `py -0p` in Command Prompt to list installed interpreters. Install Python 3.13 x64 with the Python launcher if it is missing. Close and reopen the terminal. |
| Docker says it cannot connect to the engine | Run `docker version` in PowerShell. Both Client and Server should appear. Start Docker Desktop, finish the first-run prompts and check that the selected context points to your local Linux engine with `docker context ls`. |
| Docker build cannot download an image or package | Check free space, internet connectivity, Docker Desktop proxy settings and any managed certificate requirements. Ask your administrator for the trusted CA if required. Keep TLS verification enabled. Retry setup. |
| WSL engine fails to start | Run `wsl --status` and `wsl --update` from PowerShell. Save work in every distribution before using `wsl --shutdown`, which stops all WSL sessions. Restart Docker Desktop. |
| Ubuntu cannot find Docker | For the older Ubuntu route only, confirm version 2 in `wsl -l -v`. In Docker Desktop enable integration for that distribution, apply changes, reopen Ubuntu and run `docker info`. |
| The launcher cannot bind port 8765 | In PowerShell run `Get-NetTCPConnection -LocalPort 8765 -State Listen`. Check the owning PID in Task Manager. Close a previous SiliconLab session normally. If another application owns the port, ask its owner before stopping it. |
| Editor loads but simulation fails | Run `docker image inspect siliconlab-runner:local`. Rebuild a missing image with **setup.bat**. Try the unmodified full adder. For a custom bench, use top module tb and write wave.vcd. Check the Console for the first error. |

If the issue persists, follow [the reporting guide](CONTRIBUTING.md#report-a-bug). Keep the original folder and your work intact. There is no need to reset Docker, unregister a distribution or disable your firewall.
