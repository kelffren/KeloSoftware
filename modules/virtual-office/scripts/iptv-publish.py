import json, pathlib, datetime
root=pathlib.Path(__file__).resolve().parents[1]
base=root/"src/keloTv"
library=base/"library.json"
rights=json.loads((base/"authorized.json").read_text())
old=json.loads(library.read_text()) if library.exists() else {}
rows=json.loads(pathlib.Path("iptv-report.json").read_text())
for row in rows:
    key=row["url"]
    prev=old.get(key,{})
    browser=row.get("browser",{})
    stable=bool(row.get("passed") and browser.get("passed"))
    count=prev.get("attempts",0)+1
    wins=prev.get("wins",0)+int(stable)
    meta=rights.get(key,{})
    score=round(40*int(stable)+25*max(0,1-(row.get("first_frame_seconds") or 99)/10)+15*min(1,row.get("height",0)/1080)+min(15,max(0,meta.get("interest",10)))+5*wins/count,2)
    old[key]=dict(row,attempts=count,wins=wins,score=score,stable=stable,authorized=bool(meta.get("evidence")),last_checked=datetime.datetime.now(datetime.timezone.utc).isoformat())
library.write_text(json.dumps(old,ensure_ascii=False,indent=2)+"\n")
selected=[]
for url,row in sorted(old.items(),key=lambda x:-x[1]["score"]):
    meta=rights.get(url,{})
    if row["id"].startswith("candidate-") and row["stable"] and row["score"]>=70 and meta.get("evidence"):
        selected.append(dict(id=row["id"],name=row["name"],url=url,country=meta["country"],countryName=meta["countryName"],category=meta["category"],source=meta["source"]))
(base/"generated.ts").write_text("import type { TvChannel } from './catalog';\nexport const GENERATED_CHANNELS: TvChannel[] = "+json.dumps(selected,ensure_ascii=False,indent=2)+";\n")
print("Library:",len(old),"Published candidates:",len(selected))
