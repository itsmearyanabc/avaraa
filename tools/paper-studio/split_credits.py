"""Split photo metadata: what the UI needs goes to the client bundle, credits stay on the server-rendered credits page."""
import json
p = json.load(open("src/data/photos.generated.json")); K = ("title", "author", "licence", "licenceUrl", "sourceUrl")
if "title" in next(iter(p.values())):
    json.dump({k: {x: v[x] for x in K} for k, v in p.items()}, open("src/data/photo-credits.generated.json", "w"), indent=1, ensure_ascii=False)
    json.dump({k: [v["width"], v["height"], v["alt"], v["focus"], v["blur"].split(",", 1)[1]] for k, v in p.items()}, open("src/data/photos.generated.json", "w"), separators=(",", ":"), ensure_ascii=False)
print("ok")
