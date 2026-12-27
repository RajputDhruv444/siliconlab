"""Native host launcher. Only the build tools and simulator run in containers."""

import argparse
import asyncio
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import time
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
HOST = "127.0.0.1"
PORT = 8765
IMAGE = "siliconlab-runner:local"
DESKTOP = "https://docs.docker.com/desktop/setup/install/windows-install/"


class StartupError(Exception):
    pass


def run(step, *args):
    print(step, flush=True)
    if subprocess.run(args).returncode:
        raise StartupError(
            f"{step} failed. Check the message above and retry setup.bat."
        )


def docker_ready(install):
    desktop = next(
        (
            p
            for p in (
                Path(os.environ.get("ProgramFiles", r"C:\Program Files"))
                / "Docker/Docker/Docker Desktop.exe",
                Path(os.environ.get("LOCALAPPDATA", "."))
                / "Programs/DockerDesktop/Docker Desktop.exe",
            )
            if p.is_absolute() and p.is_file()
        ),
        None,
    )
    docker = shutil.which("docker")
    if not docker and desktop:
        binary = desktop.parent / "resources/bin/docker.exe"
        if binary.is_file():
            os.environ["PATH"] = str(binary.parent) + os.pathsep + os.environ["PATH"]
            docker = str(binary)
    if not docker:
        winget = shutil.which("winget")
        if install and winget and not desktop:
            if (
                input(
                    "Install Docker Desktop with WinGet? May require admin and a restart [y/N] "
                ).lower()
                == "y"
            ):
                run(
                    "Installing Docker Desktop",
                    winget,
                    "install",
                    "--exact",
                    "--id",
                    "Docker.DockerDesktop",
                    "--source",
                    "winget",
                )
                raise StartupError(
                    "Restart Windows if prompted. Open Docker Desktop, finish its setup, then reopen setup.bat."
                )
        raise StartupError(
            f"Install or repair Docker Desktop, then reopen setup.bat. See {DESKTOP}"
        )
    for attempt in range(31):
        try:
            info = subprocess.run(
                [docker, "info", "--format", "{{.OSType}}"],
                capture_output=True,
                text=True,
                timeout=5,
            )
            if info.returncode == 0:
                if info.stdout.strip() != "linux":
                    raise StartupError(
                        "Use Docker Desktop's Switch to Linux containers option."
                    )
                return docker
        except subprocess.TimeoutExpired:
            pass
        if not desktop:
            break
        if attempt == 0:
            print(
                "Waiting for Docker Desktop. Complete any first-run prompts.",
                flush=True,
            )
            subprocess.Popen([str(desktop)])
        time.sleep(2)
    raise StartupError(
        "Docker is unavailable. Start Docker Desktop, check WSL 2 or Hyper-V, and retry. See WINDOWS.md."
    )


async def check_runner():
    from server import execute
    from fastapi import HTTPException

    try:
        result = await execute(
            'module tb; initial $display("SiliconLab ready"); endmodule'
        )
    except HTTPException as error:
        raise StartupError(
            "Docker simulation failed. Check Docker Desktop and run setup.bat again."
        ) from error
    if result["status"] != "ok" or "SiliconLab ready" not in result["runtime"]:
        raise StartupError("Icarus Verilog self-test failed. Run setup.bat again.")


def setup(docker):
    run(
        "Installing Python packages",
        sys.executable,
        "-I",
        "-m",
        "pip",
        "install",
        "-r",
        "requirements.txt",
    )
    run(
        "Building the isolated Icarus simulator",
        docker,
        "build",
        "-t",
        IMAGE,
        "-f",
        "runner/Dockerfile.windows",
        "runner",
    )
    run(
        "Building the editor with Node 24",
        docker,
        "build",
        "-f",
        "scripts/Dockerfile.ui",
        "--output",
        "type=local,dest=dist",
        ".",
    )
    asyncio.run(check_runner())


async def serve(open_browser):
    import uvicorn
    from server import app

    if not (ROOT / "dist/index.html").is_file():
        raise StartupError("Editor files are missing. Run setup.bat.")
    url = f"http://{HOST}:{PORT}/"
    with socket.socket() as listener:
        if sys.platform == "win32":
            listener.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        else:
            # Permit quick restarts after a previous connection enters TIME_WAIT.
            listener.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            listener.bind((HOST, PORT))
        except OSError as error:
            raise StartupError(
                f"Port {PORT} is busy or unavailable. Close the previous SiliconLab session and retry."
            ) from error
        print("Checking the simulator...", flush=True)
        await check_runner()
        server = uvicorn.Server(
            uvicorn.Config(app, host=HOST, port=PORT, log_level="warning")
        )
        task = asyncio.create_task(server.serve(sockets=[listener]))
        while not server.started:
            if task.done():
                await task
                raise StartupError("Server startup failed.")
            await asyncio.sleep(0.05)
        print(f"Ready: {url}  Keep this window open. Press Ctrl+C to stop.", flush=True)
        if open_browser:
            try:
                if not await asyncio.to_thread(webbrowser.open, url):
                    print("Open the address above in your browser.")
            except (OSError, webbrowser.Error):
                print("Open the address above in your browser.")
        await task


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["setup", "start"])
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    os.chdir(ROOT)
    sys.path.append(str(ROOT))
    docker = docker_ready(args.action == "setup")
    if args.action == "setup":
        setup(docker)
    else:
        asyncio.run(serve(not args.no_browser))


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    except (StartupError, OSError, ImportError, EOFError) as error:
        sys.exit(f"SiliconLab: {error}")
