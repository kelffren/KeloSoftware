"""Outbound KELO worker for explicitly approved creative jobs. No inbound ports."""
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import time
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError, URLError
from http.client import IncompleteRead
import uuid

ENDPOINT="https://kelo-software-inbox.onrender.com/computer-api/tools/"
CHUNK=16*1024
MAX=2*1024*1024
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def post(token,path,body,endpoint=ENDPOINT):
    req=Request(endpoint+path,data=json.dumps(body).encode(),headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"},method="POST")
    with build_opener(NoRedirect()).open(req,timeout=20) as r:
        return json.loads(r.read(32768))
def transfer(send,token,path,body):
    # Upload and finish are idempotent on the server. Never retry a job poll or execution.
    for attempt in range(3):
        try: return send(token,path,body)
        except HTTPError as e:
            if e.code not in (408,429,500,502,503,504) or attempt==2: raise
        except (URLError,TimeoutError,ConnectionError,IncompleteRead):
            if attempt==2: raise
        time.sleep(attempt+1)
def local_installation(root):
    p=root/".kelo-worker-id"
    if p.exists():
        value=p.read_text(encoding="ascii").strip()
        if re.fullmatch("[a-f0-9]{32}",value): return value
    value=uuid.uuid4().hex
    p.write_text(value,encoding="ascii")
    return value
def capabilities():
    from local_mcp import TOOLS
    out=[]
    for lib in ("pillow","ffmpeg","playwright"):
        name,_,ready,_=TOOLS[lib]
        if not ready(): continue
        if lib=="playwright":
            try:
                from playwright.sync_api import sync_playwright
                with sync_playwright() as p:
                    if not Path(p.chromium.executable_path).is_file(): continue
            except Exception: continue
        out.append(name)
    if "poster_png" in out: out.append("poster_pdf")
    if "poster_png" in out and "image_video" in out: out.append("promo_video")
    return out
def execute(job,tools):
    from local_mcp import ROOT, pillow, ffmpeg, playwright, poster_pdf, promo_video
    handlers={"poster_png":pillow,"image_video":ffmpeg,"render_card":playwright,"poster_pdf":poster_pdf,"promo_video":promo_video}
    name=job.get("tool")
    if name not in tools or name not in handlers: raise ValueError("Tool not approved")
    args=job.get("args")
    if not isinstance(args,dict): raise ValueError("Invalid arguments")
    if name=="image_video":
        if not re.fullmatch(r"kelo-[a-f0-9]{12}\.png",str(args.get("image",""))) or type(args.get("seconds")) is not int or not 1<=args["seconds"]<=15:
            raise ValueError("Invalid generated image")
    filename=handlers[name](args)
    if not re.fullmatch(r"kelo-[a-f0-9]{12}\.(png|mp4|pdf)",filename): raise ValueError("Invalid result")
    path=(ROOT/filename).resolve(strict=True)
    if path.parent!=ROOT or not path.is_file() or path.stat().st_size>MAX: raise ValueError("Result outside bounded workspace")
    return filename,path.read_bytes()
def cycle(token,installation,tools,send=post):
    response=send(token,"poll",{"installation":installation,"tools":tools})
    job=response.get("job")
    if not job: return False
    id=job.get("id")
    if not isinstance(id,str) or not re.fullmatch(r"[0-9a-f-]{36}",id): return False
    base={"id":id,"installation":installation}
    try:
        if not isinstance(job.get("expiresAt"),(int,float)) or job["expiresAt"]<=time.time()*1000: raise ValueError("Expired")
        filename,data=execute(job,tools)
        for i in range(0,len(data),CHUNK):
            ack=transfer(send,token,"chunk",{**base,"index":i//CHUNK,"data":base64.b64encode(data[i:i+CHUNK]).decode("ascii")})
            if ack.get("next")!=i//CHUNK+1: raise ValueError("Chunk rejected")
        transfer(send,token,"finish",{**base,"ok":True,"filename":filename,"sha256":hashlib.sha256(data).hexdigest()})
        print("Trabajo terminado: "+filename,flush=True)
    except Exception:
        try: transfer(send,token,"finish",{**base,"ok":False})
        except Exception: pass
        print("Trabajo local no completado. Comprueba dependencias y espacio libre.",flush=True)
    return True
def main():
    token=sys.stdin.readline().strip()
    if not re.fullmatch(r"[a-f0-9]{64}",token): raise SystemExit("Credencial del agente inválida.")
    from local_mcp import ROOT
    installation=local_installation(ROOT)
    tools=capabilities()
    if not tools: raise SystemExit("Ninguna herramienta disponible. Instala Pillow o FFmpeg.")
    print("KELO conectado al espacio "+str(ROOT)+" | "+", ".join(tools)+" | Ctrl+C para detener.",flush=True)
    while True:
        try: cycle(token,installation,tools)
        except Exception: print("Servidor no disponible; reintento en 5 s.",flush=True)
        time.sleep(5)
if __name__=="__main__":
    try: main()
    except KeyboardInterrupt: pass
