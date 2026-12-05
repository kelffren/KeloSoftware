"""Optional, local-only KELO MCP server. Install dependencies individually; no auto-download."""
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import uuid
from urllib.request import Request, urlopen

ROOT = Path(os.environ.get("KELO_TOOL_WORKSPACE", "~/KELO-Tools")).expanduser().resolve()
ROOT.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("HF_HUB_OFFLINE","1")
os.environ.setdefault("TRANSFORMERS_OFFLINE","1")
def source(name, suffixes):
    if not isinstance(name, str) or len(name) > 180:
        raise ValueError("Archivo inválido")
    p = (ROOT / name).resolve(strict=True)
    if ROOT not in p.parents or not p.is_file() or p.suffix.lower() not in suffixes or p.stat().st_size > 50_000_000:
        raise ValueError("Archivo fuera del espacio permitido o inválido")
    return p
def output(suffix):
    return ROOT / ("kelo-" + uuid.uuid4().hex[:12] + suffix)
def bounded(v, n=300):
    if not isinstance(v, str) or not v.strip() or len(v) > n:
        raise ValueError("Texto inválido")
    return v.strip()
def pillow(a):
    from PIL import Image, ImageDraw, ImageFont
    title=bounded(a.get("title"), 44)
    im=Image.new("RGB",(1080,1080),"#16120e")
    d=ImageDraw.Draw(im); d.rectangle((45,45,1035,1035),outline="#d8b578",width=4)
    def font_at(size):
        for name in ("DejaVuSans.ttf","arial.ttf"):
            try: return ImageFont.truetype(name,size)
            except OSError: pass
        return ImageFont.load_default(size=size)
    font=font_at(min(72, max(25, 1200//len(title))))
    d.text((540,490),title,font=font,fill="#d8b578",anchor="mm")
    d.text((540,650),bounded(a.get("subtitle","KELO"),72),font=font_at(26),fill="white",anchor="mm")
    p=output(".png");im.save(p);return p.name
def ffmpeg(a):
    p=source(a.get("image"),{".png",".jpg",".jpeg"}); duration=a.get("seconds",10)
    if type(duration) is not int or not 1<=duration<=30: raise ValueError("Duración inválida")
    out=output(".mp4")
    subprocess.run(["ffmpeg","-nostdin","-v","error","-loop","1","-i",str(p),"-t",str(duration),"-vf","scale=720:720:force_original_aspect_ratio=decrease,pad=720:720:(ow-iw)/2:(oh-ih)/2","-r","24","-threads","2","-pix_fmt","yuv420p",str(out)],check=True,timeout=35,capture_output=True)
    return out.name
def playwright(a):
    # Renders generated plain text, not arbitrary HTML or external URLs.
    from playwright.sync_api import sync_playwright
    from html import escape
    p=output(".png")
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={"width":1080,"height":1080})
        page.route("**/*",lambda route: route.abort())
        page.set_content("<body style='background:#101928;color:white;font:48px sans-serif;padding:64px'><h1>"+escape(bounded(a.get("title"),100))+"</h1><p>"+escape(bounded(a.get("text"),1000))+"</p></body>")
        page.screenshot(path=str(p));browser.close()
    return p.name
def docling(a):
    from docling.document_converter import DocumentConverter
    p=source(a.get("file"),{".pdf",".docx",".pptx"})
    result=DocumentConverter().convert(str(p)).document.export_to_markdown()
    out=output(".md");out.write_text(result,encoding="utf-8");return out.name
def desktop(a):
    if a.get("confirmDesktop") is not True: raise ValueError("Confirma captura del escritorio")
    import pyautogui
    p=output(".png");pyautogui.screenshot().save(p);return p.name
def http_json(port,path,data=None):
    req=Request("http://127.0.0.1:"+str(port)+path, data=json.dumps(data).encode() if data is not None else None,headers={"Content-Type":"application/json"})
    # Loopback-only endpoints; refuse redirects.
    from urllib.request import build_opener, HTTPRedirectHandler
    class NoRedirect(HTTPRedirectHandler):
        def redirect_request(self,*args,**kwargs): return None
    with build_opener(NoRedirect()).open(req,timeout=8) as r:
        return json.loads(r.read(1_000_001))
def node_red(a):
    # Read-only; never deploy or trigger arbitrary flows.
    flows=http_json(1880,"/flows")
    out=output(".json");out.write_text(json.dumps(flows,ensure_ascii=False),encoding="utf-8");return out.name
def comfy(a):
    # Owner-provided API workflow, only its configured text node is changed.
    workflow=source(os.environ.get("KELO_TOOL_COMFY_WORKFLOW","workflow-api.json"),{".json"})
    node=os.environ.get("KELO_TOOL_COMFY_TEXT_NODE","")
    data=json.loads(workflow.read_text(encoding="utf-8"))
    if node not in data or "text" not in data[node].get("inputs",{}): raise ValueError("Nodo de texto sin configurar")
    data[node]["inputs"]["text"]=bounded(a.get("prompt"),1000)
    r=http_json(8188,"/prompt",{"prompt":data})
    return "Enviado a ComfyUI (no terminado): "+str(r.get("prompt_id","sin ID"))
def voice(a):
    # Tone conversion of locally owned recordings; no automatic weight download.
    if a.get("voiceConsent") is not True: raise ValueError("Se requiere autorización de la voz")
    from openvoice.api import ToneColorConverter
    from openvoice import se_extractor
    import torch
    source_audio=source(a.get("audio"),{".wav"})
    reference=source(a.get("reference"),{".wav"})
    ckpt=Path(os.environ["KELO_TOOL_OPENVOICE_CHECKPOINTS"]).resolve(strict=True)
    converter=ToneColorConverter(str(ckpt/"config.json"), device="cpu")
    converter.load_ckpt(str(ckpt/"checkpoint.pth"))
    src_se,_=se_extractor.get_se(str(source_audio),converter,vad=True)
    tgt_se,_=se_extractor.get_se(str(reference),converter,vad=True)
    out=output(".wav")
    with torch.inference_mode():
        converter.convert(audio_src_path=str(source_audio),src_se=src_se,tgt_se=tgt_se,output_path=str(out),message="@KELO")
    return out.name
def schema(props,required=()):
    return {"type":"object","properties":{k:{"type":v} for k,v in props.items()},"required":list(required),"additionalProperties":False}
TOOLS={
 "pillow":("poster_png",pillow,lambda:importlib.util.find_spec("PIL") is not None,schema({"title":"string","subtitle":"string"},["title"])),
 "ffmpeg":("image_video",ffmpeg,lambda:bool(shutil.which("ffmpeg")),schema({"image":"string","seconds":"integer"},["image"])),
 "playwright":("render_card",playwright,lambda:importlib.util.find_spec("playwright") is not None,schema({"title":"string","text":"string"},["title","text"])),
 "docling":("document_markdown",docling,lambda:importlib.util.find_spec("docling") is not None,schema({"file":"string"},["file"])),
 "pyautogui":("desktop_screenshot",desktop,lambda:importlib.util.find_spec("pyautogui") is not None,schema({"confirmDesktop":"boolean"},["confirmDesktop"])),
 "node-red":("read_flows",node_red,lambda:True,schema({})),
 "comfyui":("queue_image",comfy,lambda:bool(os.environ.get("KELO_TOOL_COMFY_TEXT_NODE")),schema({"prompt":"string"},["prompt"])),
 "openvoice":("convert_voice",voice,lambda:bool(os.environ.get("KELO_TOOL_OPENVOICE_CHECKPOINTS")) and importlib.util.find_spec("openvoice") is not None,schema({"audio":"string","reference":"string","voiceConsent":"boolean"},["audio","reference","voiceConsent"]))
}
def dispatch(method,params):
    if method=="initialize":
        return {"protocolVersion":"2024-11-05","capabilities":{"tools":{}},"serverInfo":{"name":"KELO Local","version":"1.0"}}
    name,handler,ready,shape=TOOLS[sys.argv[1]]
    if method=="tools/list":
        return {"tools":[{"name":name,"description":"KELO local: "+name,"inputSchema":shape}] if ready() else []}
    if method=="tools/call" and ready() and params.get("name")==name:
        result=handler(params.get("arguments",{}))
        return {"content":[{"type":"text","text":result}],"isError":False}
    raise ValueError("Herramienta no disponible")
if __name__=="__main__":
    if len(sys.argv)!=2 or sys.argv[1] not in TOOLS: sys.exit(2)
    for line in sys.stdin:
        req={}
        try:
            req=json.loads(line)
            if "id" not in req: continue
            # Dependencies may print diagnostics; keep protocol stdout clean.
            from contextlib import redirect_stdout
            with redirect_stdout(sys.stderr):
                result=dispatch(req["method"],req.get("params",{}))
            res={"jsonrpc":"2.0","id":req["id"],"result":result}
        except Exception:
            res={"jsonrpc":"2.0","id":req.get("id") if isinstance(req,dict) else None,"error":{"code":-32603,"message":"Herramienta local no disponible o argumentos inválidos"}}
        print(json.dumps(res,ensure_ascii=False),flush=True)
