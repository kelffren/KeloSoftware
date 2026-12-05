import concurrent.futures, json, pathlib, re, subprocess, time
root = pathlib.Path(__file__).resolve().parents[1]
catalog = (root / "src/keloTv/catalog.ts").read_text()
channels = [dict(id=i,name=n,url=u) for i,n,u in re.findall(r'id: "([^"]+)", name: "([^"]+)".*?url: "(https://[^"]+)"', catalog)]
def audit(c):
    start=time.monotonic()
    first=None
    try:
        start=time.monotonic()
        q=subprocess.run(["ffmpeg","-nostdin","-v","error","-rw_timeout","10000000","-i",c["url"],"-map","0:v:0","-frames:v","1","-f","null","-"],capture_output=True,timeout=25)
        first=round(time.monotonic()-start,3)
        if q.returncode: raise RuntimeError("first frame failed")
        with __import__("tempfile").TemporaryDirectory() as d:
            out=pathlib.Path(d)/"sample.ts"
            t=time.monotonic()
            q=subprocess.run(["ffmpeg","-nostdin","-v","error","-rw_timeout","10000000","-i",c["url"],"-map","0:v:0","-t","30","-c:v","copy","-an","-y",str(out)],capture_output=True,timeout=65)
            elapsed=time.monotonic()-t
            if q.returncode: raise RuntimeError("sample failed")
            probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(out)],timeout=10))
            v=probe["streams"][0]; duration=float(probe["format"]["duration"])
            return dict(c,first_frame_seconds=first,width=v["width"],height=v["height"],sample_seconds=duration,video_mbps=round(out.stat().st_size*8/duration/1e6,3),download_mbps=round(out.stat().st_size*8/elapsed/1e6,3),passed=duration>=28 and first<=5 and v["height"]>=720 and out.stat().st_size*8/elapsed  >= 1.4*out.stat().st_size*8/duration)
    except Exception as e:
        return dict(c,passed=False,first_frame_seconds=first,error=str(e))
# Discover a bounded shortlist; public listing is not permission to publish.
import urllib.request
wanted = {"Outside TV","Outside","GoPro TV","GoPro","Motorvision TV","Motorvision","WildEarth","Love Nature","NASA+","FailArmy","The Pet Collective","Explore.org","Explore","FashionTV","NASA TV","NASA+","NHK World Japan","Arirang TV","Red Bull TV","FashionTV","DW Español","Color Visión","Teleantillas","CDN","Telesistema","Telemicro","France 24 English","ABC News Live","CBS News"}
try:
    with urllib.request.urlopen("https://iptv-org.github.io/iptv/index.m3u",timeout=20) as response:
        playlist=response.read(12_000_000).decode("utf-8","replace")
    name=None
    for line in playlist.splitlines():
        if line.startswith("#EXTINF:"):
            name=line.rsplit(",",1)[-1].strip()
        elif line.startswith("https://") and name:
            clean=re.sub(r"\s*\([^)]*\)\s*$","",name)
            if clean in wanted and not any(c["url"]==line or c["name"]==clean for c in channels):
                channels.append(dict(id="candidate-"+re.sub(r"[^a-z0-9]+","-",clean.lower()),name=clean,url=line,rights_review="pending"))
            name=None
except Exception as e:
    print("Discovery failed:",e)
library=root/"src/keloTv/library.json"
if library.exists():
    for previous in json.loads(library.read_text()).values():
        if not any(c["url"]==previous["url"] for c in channels):
            channels.append({k:previous[k] for k in ("id","name","url")})
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results=list(pool.map(audit,channels))
results.sort(key=lambda x:(not x["passed"],x.get("first_frame_seconds") or 999))
pathlib.Path("iptv-report.json").write_text(json.dumps(results,indent=2))
pathlib.Path("iptv-verified.json").write_text(json.dumps([x for x in results if x["passed"]],indent=2))
print(json.dumps(results,indent=2))
