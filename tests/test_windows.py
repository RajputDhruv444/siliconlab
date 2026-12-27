"""Launcher behavior without a desktop, package installation or browser automation."""

import asyncio
from pathlib import Path
from unittest.mock import patch, AsyncMock
import pytest
from scripts import windows


def test_missing_docker():
    with patch.object(windows.shutil, "which", return_value=None), patch.object(
        Path, "is_file", return_value=False
    ):
        with pytest.raises(windows.StartupError, match="Docker Desktop"):
            windows.docker_ready(False)


def test_wrong_container_mode():
    with patch.object(windows.shutil, "which", return_value="docker"), patch.object(
        windows.subprocess, "run"
    ) as call:
        call.return_value.returncode = 0
        call.return_value.stdout = "windows"
        with pytest.raises(windows.StartupError, match="Linux containers"):
            windows.docker_ready(False)


def test_browser_only_after_ready():
    import uvicorn

    opened = []

    class Server:
        def __init__(self, config):
            self.started = False

        async def serve(self, sockets):
            assert not opened
            self.started = True
            while not opened:
                await asyncio.sleep(0.01)

    def record(url):
        opened.append(url)
        return True

    async def launch():
        await asyncio.wait_for(windows.serve(True), 3)

    with patch.object(windows, "PORT", 0), patch.object(
        windows, "check_runner", new_callable=AsyncMock
    ), patch.object(uvicorn, "Server", Server), patch.object(
        windows.webbrowser, "open", record
    ):
        asyncio.run(launch())
    assert opened == ["http://127.0.0.1:0/"]


def test_failed_self_test_blocks_browser():
    with patch.object(windows, "PORT", 0), patch.object(
        windows, "check_runner", side_effect=windows.StartupError("failed")
    ), patch.object(windows.webbrowser, "open") as launch:
        with pytest.raises(windows.StartupError, match="failed"):
            asyncio.run(windows.serve(True))
        launch.assert_not_called()
