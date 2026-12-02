import concurrent.futures, json, pathlib, re, subprocess, time
root = pathlib.Path(__file__).resolve().parents[1]
catalog = (root / "src/keloTv/catalog.ts").read_text()
channels = [dict(id=i,name=n,url=u) for i,n,u in re.findall(r'id: "([^"]+)", name: "([^"]+)".*?url: "(https://[^"]+)"', catalog)]
def audit(c):
    start=time.monotonic()
    first=None
    try:
        p=subprocess.Popen(["ffmpeg","-nostdin","-v","error","-rw_timeout","10000000","-i",c["url"],"-map","0:v:0","-t","30","-c:v","copy","-an","-progress","pipe:1","-f","mpegts","-y","/dev/null"],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
        # Separate bounded probe measures first decoded frame.
        p.kill(); p.communicate()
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
            return dict(c,first_frame_seconds=first,width=v["width"],height=v["height"],sample_seconds=duration,video_mbps=round(out.stat().st_size*8/duration/1e6,3),download_mbps=round(out.stat().st_size*8/elapsed/1e6,3),passed=duration>=28 and first<=8)
    except Exception as e:
        return dict(c,passed=False,first_frame_seconds=first,error=str(e))
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results=list(pool.map(audit,channels))
results.sort(key=lambda x:(not x["passed"],x.get("first_frame_seconds") or 999))
pathlib.Path("iptv-report.json").write_text(json.dumps(results,indent=2))
pathlib.Path("iptv-verified.json").write_text(json.dumps([x for x in results if x["passed"]],indent=2))
print(json.dumps(results,indent=2))
