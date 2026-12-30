"""Makes src/main/resources/places/india.tsv, the list in which the backend finds a village.

Use: python make_places.py IN.txt Habitation india.tsv

IN.txt      every district and taluka of India, and villages of Maharashtra, from GeoNames (CC BY 4.0):
            https://download.geonames.org/export/dump/IN.zip, unpacked
Habitation  the villages and hamlets of Maharashtra that GeoNames misses, from the rural roads programme PMGSY of the
            Ministry of Rural Development (Government Open Data License - India): the folder with Habitation.dbf and .shp of
            https://github.com/datameet/pmgsy-geosadak/blob/master/data/Habitation/Maharashtra.zip, unpacked
"""
import math
import re
import statistics
import struct
import sys
import unicodedata
from collections import Counter, defaultdict

MAHARASHTRA = "16"
# New official names that the source may not have yet
RENAMED = {"Aurangabad": ["Chhatrapati Sambhajinagar", "Sambhajinagar"], "Osmanabad": ["Dharashiv"], "Ahmadnagar": ["Ahilyanagar", "Ahmednagar"]}
SAME = 4  # km: two places with one name this close together are the same one
UNKNOWN = 500  # people, for a village of GeoNames that the other list does not have
readable = re.compile(r"^[A-Za-z\u00c0-\u024f\u1e00-\u1eff\u0900-\u097f .'()-]+$")


def plain(name):
    """Like PlaceFinder.plain"""
    text = re.sub("[\u0300-\u036f]", "", unicodedata.normalize("NFD", name).lower())
    text = "".join(c for c in text if c.isalpha() or unicodedata.category(c)[0] == "M")
    return re.sub(r"([a-z])\1", r"\1", text.replace("w", "v").replace("ee", "i").replace("oo", "u"))


def sounds(name):
    """Like PlaceFinder.sounds: Baswant and Basawant are the same"""
    text = plain(name)
    return text[:1] + re.sub(r"(.)\1", r"\1", re.sub("[aeiouy]", "", re.sub("ga+v$", "gaon", text)[1:]))


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians((a[0] + b[0]) / 2)))


def from_geonames(path):
    for line in open(path, encoding="utf-8"):
        r = line.rstrip("\n").split("\t")
        name, ascii_name, others, lat, lon, kind, code, state, district, taluka = r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[10], r[11], r[12]
        if code == "ADM2" and district:
            level = "D"
        elif code == "ADM3" and district and taluka:
            level = "T"
        elif kind == "P" and state == MAHARASHTRA and district and taluka and code not in ("PPLQ", "PPLH"):
            level = "V"
        else:
            continue
        names = [re.sub(r" (Division|District)$", "", ascii_name)] + ([] if ascii_name == name else [name]) + others.split(",")
        if level == "D" and state == MAHARASHTRA:
            names += RENAMED.get(names[0], [])
        names = list(dict.fromkeys(n for n in names if n and readable.match(n)))
        if names:
            yield {"level": level, "state": state, "district": district, "taluka": taluka if level != "D" else "",
                   "at": (float(lat), float(lon)), "names": names, "people": int(r[14]) or UNKNOWN}


def from_pmgsy(folder):
    table = open(folder + "/Habitation.dbf", "rb").read()
    points = open(folder + "/Habitation.shp", "rb").read()
    count, head, length = struct.unpack("<IHH", table[4:12])
    fields, at = [], 32
    while table[at] != 13:
        fields.append((table[at:at + 11].split(b"\0")[0].decode(), table[at + 16]))
        at += 32
    point = 100
    for row in range(count):
        at, record = head + row * length + 1, {}
        for field, size in fields:
            record[field] = table[at:at + size].decode("utf-8", "replace").strip()
            at += size
        lon, lat = struct.unpack("<dd", points[point + 12:point + 28])
        point += 8 + struct.unpack(">I", points[point + 4:point + 8])[0] * 2
        name = re.sub(r"\s+", " ", record["HAB_NAME"]).strip(" .-")
        if 15 < lat < 23 and 72 < lon < 81 and len(name) > 2 and readable.match(name):
            people = record["TOT_POPULA"]
            yield {"block": record["BLOCK_ID"], "at": (lat, lon), "names": [name.title() if name.isupper() else name],
                   "people": int(people) if people.isdigit() else 0}


def talukas_of_blocks(found, known, talukas):
    """Their list has a number for the taluka and no name: it is the one where most villages of the same name are."""
    by_name = defaultdict(list)
    for v in known:
        for n in v["names"]:
            by_name[plain(n)].append(v)
    votes, places = defaultdict(Counter), defaultdict(list)
    for h in found:
        places[h["block"]].append(h["at"])
        near = min(by_name[plain(h["names"][0])], key=lambda v: km(v["at"], h["at"]), default=None)
        if near and km(near["at"], h["at"]) < SAME:
            votes[h["block"]][near["district"], near["taluka"]] += 1
    result = {block: v.most_common(1)[0][0] for block, v in votes.items() if v.most_common(1)[0][1] > 2}
    # GeoNames has no villages in some talukas: there the middle decides
    free = [t for t in talukas if (t["district"], t["taluka"]) not in result.values()]
    for block, spots in places.items():
        if block not in result:
            middle = (statistics.median(a for a, _ in spots), statistics.median(o for _, o in spots))
            near = min(free, key=lambda t: km(t["at"], middle))
            if km(near["at"], middle) < 16:
                result[block] = near["district"], near["taluka"]
            else:
                print("no taluka for block", block, "with", len(spots), "places")
    return result


rows = list(from_geonames(sys.argv[1]))
villages = [r for r in rows if r["level"] == "V"]
found = sorted(from_pmgsy(sys.argv[2]), key=lambda h: -h["people"])
taluka_of = talukas_of_blocks(found, villages, [r for r in rows if r["level"] == "T" and r["state"] == MAHARASHTRA])
kept = defaultdict(list)
for v in villages:
    for n in {sounds(n) for n in v["names"]}:
        kept[v["district"], v["taluka"], n].append(v)
for h in found:
    if h["block"] in taluka_of:
        district, taluka = taluka_of[h["block"]]
        same_name = kept[district, taluka, sounds(h["names"][0])]
        same = next((v for v in same_name if km(v["at"], h["at"]) < SAME), None)
        if same is None:
            h.update(level="V", state=MAHARASHTRA, district=district, taluka=taluka)
            same_name.append(h)
            rows.append(h)
        else:
            same["people"] = max(h["people"], same["people"])
            if plain(h["names"][0]) not in map(plain, same["names"]):
                same["names"].append(h["names"][0])

# The biggest village first, because that is the one meant when a taluka has two with one name
rows.sort(key=lambda r: ("DTV".index(r["level"]), r["state"], r["district"], r["taluka"], -r["people"] if r["level"] == "V" else 0, r["names"][0]))
with open(sys.argv[3], "w", encoding="utf-8", newline="\n") as out:
    out.write("# Places from https://www.geonames.org (CC BY 4.0) and, for villages of Maharashtra, from the PMGSY Rural Connectivity\n")
    out.write("# Datasets 2022, Ministry of Rural Development, https://geosadak-pmgsy.nic.in/opendata/ (Government Open Data License - India)\n")
    out.write("# Made by tools/make_places.py: level (district, taluka, village), state, district, taluka, latitude, longitude, names\n")
    for r in rows:
        out.write("\t".join([r["level"], r["state"], r["district"], r["taluka"], f"{r['at'][0]:.3f}", f"{r['at'][1]:.3f}", "|".join(r["names"])]) + "\n")
print(len(rows), "places,", sum(r["level"] == "V" for r in rows), "of them villages")
