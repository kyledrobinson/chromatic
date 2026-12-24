"""Publish the locally built Chromatic artifact through the hosting MCP."""
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import tarfile
import urllib.error
import urllib.request

SERVER = "https://business53.web-hosting.com/mcp"
ROOT = Path("dist/client")
TOKEN = os.environ["NAMECHEAP_MCP_TOKEN"]
stage = "chromatic-ci-" + os.environ["GITHUB_RUN_ID"] + "-" + os.environ.get("GITHUB_RUN_ATTEMPT", "1")
session = None
sequence = 0


def rpc(method, params=None, notification=False):
    global sequence, session
    sequence += 1
    payload = {"jsonrpc": "2.0", "method": method}
    if not notification:
        payload["id"] = sequence
    if params is not None:
        payload["params"] = params
    headers = {"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
    if session:
        headers["Mcp-Session-Id"] = session
    request = urllib.request.Request(SERVER, data=json.dumps(payload).encode(), headers=headers, method="POST")
    with urllib.request.urlopen(request, timeout=90) as response:
        session = response.headers.get("Mcp-Session-Id", session)
        raw = response.read().decode()
        if not raw:
            return {}
        if "text/event-stream" in response.headers.get("Content-Type", ""):
            raw = next(line[5:].strip() for line in raw.splitlines() if line.startswith("data:"))
        result = json.loads(raw)
    if "error" in result or result.get("result", {}).get("isError"):
        raise RuntimeError("Hosting MCP request failed: " + json.dumps(result.get("error") or result.get("result"))[:1000])
    return result.get("result", {}).get("structuredContent", {})


def call(name, arguments):
    return rpc("tools/call", {"name": name, "arguments": arguments})


def run(program, args):
    result = call("exec_run", {"root": "home", "executable": program, "args": args, "max_runtime": "120s"})
    if result.get("exit_code") != 0:
        raise RuntimeError(f"Remote {program} failed: {result.get('stderr', '')}")
    return result


rpc("initialize", {"protocolVersion": "2025-03-26", "capabilities": {}, "clientInfo": {"name": "chromatic-github-deploy", "version": "1"}})
rpc("notifications/initialized", notification=True)

buffer = io.BytesIO()
with tarfile.open(fileobj=buffer, mode="w:gz") as archive:
    for name in ("index.html", "assets", "icon.png", "og-canadian.png", "toronto.php"):
        path = ROOT / name
        if not path.exists():
            raise RuntimeError(f"Missing build output: {path}")
        archive.add(path, arcname=name)
artifact = buffer.getvalue()
digest = hashlib.sha256(artifact).hexdigest()

snapshot = call("git_snapshot", {"domain": "shimm3r.com", "message": "Before Chromatic automated deployment " + os.environ["GITHUB_SHA"][:12]})
print("Previous site snapshot:", snapshot.get("ref", "unknown"))
call("fs_mkdir", {"root": "home", "path": stage})
for i, offset in enumerate(range(0, len(artifact), 120000)):
    part = base64.b64encode(artifact[offset:offset + 120000]).decode()
    call("fs_write", {"root": "home", "path": f"{stage}/part-{i:04}.b64", "content": part})

php = "$p=$argv[1];$out=fopen($p.'/site.tar.gz','wb');$files=glob($p.'/part-*.b64');sort($files);foreach($files as $f){$d=base64_decode(file_get_contents($f),true);if($d===false)exit(2);fwrite($out,$d);}fclose($out);if(hash_file('sha256',$p.'/site.tar.gz')!==$argv[2])exit(3);"
run("php", ["-r", php, stage, digest])
run("tar", ["-xzf", stage + "/site.tar.gz", "-C", stage])
run("cp", ["-a", stage + "/toronto.php", stage + "/assets", stage + "/icon.png", stage + "/og-canadian.png", "public_html/"])
run("cp", [stage + "/index.html", "public_html/.chromatic-next.html"])
run("php", ["-r", "if(!rename('public_html/.chromatic-next.html','public_html/index.html'))exit(1);"])

request = urllib.request.Request("https://shimm3r.com/", headers={"User-Agent": "Chromatic-Deploy/1.0"})
with urllib.request.urlopen(request, timeout=30) as response:
    if response.status != 200 or b"Perspectives" not in response.read():
        raise RuntimeError("Live site verification failed")
print("Chromatic is live at https://shimm3r.com/")
call("fs_rmdir", {"root": "home", "path": stage, "recursive": True})
