# Run SiliconLab on Windows 11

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
