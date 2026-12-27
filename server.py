"""Loopback-only API. Never pass HDL to a host subprocess."""

import asyncio
import base64
import binascii
import json
import uuid
from pathlib import Path
from fastapi import FastAPI, Request, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent
VERSION = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
app = FastAPI(
    title="SiliconLab", version=VERSION, docs_url=None, redoc_url=None, openapi_url=None
)


@app.middleware("http")
async def browser_protection(request: Request, call_next):
    response = await call_next(request)
    response.headers["Content-Security-Policy"] = (
        "frame-ancestors 'none'; base-uri 'none'; object-src 'none'"
    )
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    # Windows registry MIME overrides can otherwise break module loading with nosniff.
    if response.status_code == 200:
        mime = {
            ".js": "text/javascript",
            ".css": "text/css",
            ".svg": "image/svg+xml",
        }.get(Path(request.url.path).suffix)
        if mime:
            response.headers["Content-Type"] = mime
    if request.url.path == "/api/run":
        response.headers["Cache-Control"] = "no-store"
    return response


app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])
busy = asyncio.Lock()
FLAGS = "--network none --read-only --cap-drop ALL --security-opt no-new-privileges --tmpfs /work:rw,noexec,nosuid,nodev,size=16m,mode=1777 --ulimit cpu=2 --ulimit nproc=32 --ulimit nofile=64 --ulimit fsize=1048576 --memory 256m --pids-limit 32 --ulimit core=0 --pull never".split()


class Job(BaseModel):
    design: str = Field(max_length=32768)
    bench: str = Field(max_length=32768)


async def execute(source):
    name = "siliconlab-" + uuid.uuid4().hex
    try:
        process = await asyncio.create_subprocess_exec(
            "docker",
            "run",
            "-i",
            "--rm",
            "--name",
            name,
            *FLAGS,
            "siliconlab-runner:local",
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
        )
    except OSError:
        raise HTTPException(503, "Docker is unavailable.")
    try:
        async with asyncio.timeout(10):
            # Bound even malformed output from a compromised worker.
            process.stdin.write(source.encode())
            process.stdin.close()
            output = bytearray()
            while chunk := await process.stdout.read(65536):
                output.extend(chunk)
                if len(output) > 4300000:
                    raise HTTPException(413, "Worker output exceeded limit.")
            if await process.wait():
                raise HTTPException(
                    503,
                    "Check Docker and rerun setup.bat on Windows or bash runner/build.sh on Linux.",
                )
    except TimeoutError:
        raise HTTPException(408, "Simulation exceeded 10 seconds.")
    finally:
        if process.returncode is None:
            process.kill()
            cleanup = await asyncio.create_subprocess_exec(
                "docker",
                "rm",
                "-f",
                name,
                stdout=asyncio.subprocess.DEVNULL,
                stderr=asyncio.subprocess.DEVNULL,
            )
            await asyncio.wait_for(cleanup.wait(), 5)
    try:
        status, *data = bytes(output).splitlines()
        stage = status.decode()
        if stage not in ("compile", "runtime", "ok"):
            raise ValueError
        compiler, runtime, vcd = [
            base64.b64decode(s, validate=True).decode("utf8", "replace") for s in data
        ]
        if stage == "ok" and any(
            line.startswith(("ERROR:", "FATAL:")) for line in runtime.splitlines()
        ):
            stage = "runtime"
        return dict(status=stage, compiler=compiler, runtime=runtime, vcd=vcd)
    except (ValueError, binascii.Error):
        raise HTTPException(502, "Invalid runner response.")


@app.post("/api/run")
async def run(request: Request):
    host = request.headers["host"]
    if (
        request.headers.get("origin", f"http://{host}") != f"http://{host}"
        or request.headers.get("x-siliconlab") != "1"
    ):
        raise HTTPException(403, "Local clients only")
    size = request.headers.get("content-length", "")
    if (
        not size.isdecimal()
        or len(size) > 6
        or int(size) > 160000
        or "transfer-encoding" in request.headers
    ):
        raise HTTPException(413, "Request too large")
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > int(size):
            raise HTTPException(413, "Request exceeds declared length")
        body.extend(chunk)
    try:
        job = Job.model_validate_json(body)
    except ValueError:
        raise HTTPException(422, "Invalid design or bench (32 KiB each)")
    if busy.locked():
        raise HTTPException(429, "Simulator busy")
    async with busy:
        return await execute(job.design + '\n`line 1 "testbench.sv" 0\n' + job.bench)


app.mount("/", StaticFiles(directory=ROOT / "dist", html=True, check_dir=False))
