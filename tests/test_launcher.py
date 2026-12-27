"""Check the Linux side of the WSL launcher against actual built assets."""

import json
import subprocess
from urllib.request import Request, urlopen


def test_launcher():
    url = "http://127.0.0.1:8765/"
    server = subprocess.Popen(
        ["bash", "scripts/local.sh"], stdout=subprocess.PIPE, text=True
    )
    try:
        assert url in server.stdout.readline()
        with urlopen(url, timeout=5) as page:
            assert b"SiliconLab" in page.read()
        second = subprocess.run(
            ["bash", "scripts/local.sh"], capture_output=True, timeout=10
        )
        assert second.returncode and b"busy" in second.stderr
        job = {
            "design": "module inv(input a,output y); assign y=~a; endmodule",
            "bench": """module tb; reg a; wire y; inv dut(a,y);
               initial begin
                 $dumpfile("wave.vcd"); $dumpvars(0,tb);
                 a=0; #1; if(y!==1) $fatal;
                 a=1; #1; if(y!==0) $fatal;
                 $finish;
               end endmodule""",
        }
        request = Request(
            url + "api/run",
            data=json.dumps(job).encode(),
            headers={
                "X-SiliconLab": "1",
                "Origin": url.rstrip("/"),
                "Content-Type": "application/json",
            },
        )
        with urlopen(request, timeout=15) as response:
            result = json.load(response)
            assert result["status"] == "ok" and "#2" in result["vcd"]
    finally:
        server.terminate()
        server.wait(timeout=5)
