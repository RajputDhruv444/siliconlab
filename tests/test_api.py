import json
import subprocess
from fastapi.testclient import TestClient
from server import app

client = TestClient(app, base_url="http://localhost")
headers = {"X-SiliconLab": "1"}


def submit(design="", bench=""):
    response = client.post(
        "/api/run", json=dict(design=design, bench=bench), headers=headers
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_local_only():
    assert client.post("/api/run", json={}).status_code == 403
    assert (
        client.post(
            "/api/run", json={}, headers={**headers, "Origin": "https://example.com"}
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/run", json={}, headers={**headers, "Host": "example.com"}
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/api/run", json={"design": "x" * 33000, "bench": ""}, headers=headers
        ).status_code
        == 422
    )


def test_examples():
    jobs = json.loads(
        subprocess.check_output(
            [
                "node",
                "--experimental-strip-types",
                "--input-type=module",
                "-e",
                """
import {examples,template} from './src/logic.ts'
console.log(JSON.stringify(examples.map(e=>({design:e.source,bench:template(e.source).bench}))))
""",
            ]
        )
    )
    assert len(jobs) >= 10
    for i, job in enumerate(jobs):
        result = submit(**job)
        assert result["status"] == "ok", result
        assert "$enddefinitions" in result["vcd"]
        if i == 0:
            rows = [
                s[7:] for s in result["runtime"].splitlines() if s.startswith("SL_ROW ")
            ]
            assert len(rows) == 8
            for n, row in enumerate(rows):
                a, b, c, s, out = map(int, row.split())
                assert 4 * a + 2 * b + c == n
                assert a + b + c == s + out * 2


def test_errors():
    assert (
        submit(bench='module tb; initial $error("failed"); endmodule')["status"]
        == "runtime"
    )
    assert submit("module bad(")["status"] == "compile"
    result = submit(bench='module tb; initial $fatal(1,"failed"); endmodule')
    assert result["status"] == "runtime" and "failed" in result["runtime"]


def test_isolation():
    result = submit(bench="""module tb; integer fd; initial begin
        fd=$fopen("/etc/passwd","r"); if(fd) $fatal(1);
        fd=$fopen("/workspace/siliconlab/LICENSE","r"); if(fd) $fatal(1);
        fd=$fopen("/escaped","w"); if(fd) $fatal(1);
        fd=$fopen("local","w"); if(!fd) $fatal(1);
        $display("isolated");
    end endmodule""")
    assert result["status"] == "ok" and "isolated" in result["runtime"]
    assert (
        submit(bench='module tb; initial if($fopen("local","r")) $fatal(1); endmodule')[
            "status"
        ]
        == "ok"
    )


def test_cpu_limit():
    result = submit(bench="module tb; integer i; initial forever i=i+1; endmodule")
    assert result["status"] == "runtime"
