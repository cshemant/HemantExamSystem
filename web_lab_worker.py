"""Dedicated Docker runner for the new lab; existing compiler backends are unchanged."""
import json, os, subprocess, tempfile, threading, uuid
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
from web_lab_catalog import validate_project

IMAGE='lwh-web-lab:1'
API='https://jsonplaceholder.typicode.com/todos/1'
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None

def fixed_api_response():
    with build_opener(NoRedirect()).open(Request(API,headers={'Accept':'application/json','User-Agent':'LWH-Web-Lab/1'}),timeout=8) as r:
        raw=r.read(65537)
        if len(raw)>65536: raise RuntimeError('API response exceeded limit.')
        body=raw.decode('utf-8'); json.loads(body)
        return {'status':r.status,'body':body}

def execute_web_lab(language,source):
    project=validate_project(source,language)
    name='lwh-web-lab-'+uuid.uuid4().hex
    with tempfile.TemporaryDirectory(prefix='lwh-web-',dir=os.getenv('CODE_RUNNER_WORK_ROOT') or None) as directory:
        folder=Path(directory); folder.chmod(0o755)
        (folder/'project.json').write_text(json.dumps(project),encoding='utf-8')
        if project['experiment']==4:
            try: response=fixed_api_response()
            except Exception as exc: raise RuntimeError('JSONPlaceholder is unavailable; retry the live GET experiment.') from exc
            (folder/'api_response.json').write_text(json.dumps(response),encoding='utf-8')
        for file in folder.iterdir():file.chmod(0o644)
        args=['docker','run','--rm','--name',name,'--pull=never','--network','none','--memory','256m','--cpus','1','--pids-limit','64','--read-only','--tmpfs','/tmp:rw,exec,nosuid,nodev,size=32m,mode=1777','--security-opt','no-new-privileges','--cap-drop','ALL','--user','1000:1000','--mount',f'type=bind,source={folder.resolve()},target=/project,readonly',IMAGE]
        proc=None; output=bytearray(); overflow=threading.Event()
        try:
            proc=subprocess.Popen(args,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
            def read():
                while True:
                    chunk=proc.stdout.read(4096)
                    if not chunk:break
                    remaining=50000-len(output);output.extend(chunk[:remaining])
                    if len(chunk)>remaining:overflow.set();proc.kill();break
            reader=threading.Thread(target=read,daemon=True);reader.start()
            try: code=proc.wait(timeout=18)
            except subprocess.TimeoutExpired:proc.kill();proc.wait();code=124
            reader.join(timeout=2)
            if overflow.is_set():code=125;output.extend(b'\nOutput limit exceeded.')
            elif code==124:output.extend(b'\nExecution timed out.')
            return {'output':output.decode('utf-8','replace') or '(Program finished with no output.)','exit_code':code,'success':code==0}
        finally:
            if proc is not None and proc.poll() is None:proc.kill();proc.wait()
            try:subprocess.run(['docker','rm','-f',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=8)
            except (OSError,subprocess.TimeoutExpired):pass
