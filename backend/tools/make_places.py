"""Makes src/main/resources/places/india.tsv, the list in which the backend finds a village.

Source: https://download.geonames.org/export/dump/IN.zip, unpacked. Use: python make_places.py IN.txt india.tsv
It keeps every district and taluka of India, and the villages of Maharashtra.
"""
import re
import sys

MAHARASHTRA = "16"
# New official names that the source may not have yet
RENAMED = {"Aurangabad": ["Chhatrapati Sambhajinagar", "Sambhajinagar"], "Osmanabad": ["Dharashiv"], "Ahmadnagar": ["Ahilyanagar", "Ahmednagar"]}
readable = re.compile(r"^[A-Za-z\u00c0-\u024f\u1e00-\u1eff\u0900-\u097f .'()-]+$")

rows = []
for line in open(sys.argv[1], encoding="utf-8"):
    r = line.rstrip("\n").split("\t")
    name, plain, others, lat, lon, kind, code, state, district, taluka = r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[10], r[11], r[12]
    if code == "ADM2" and district:
        level = "D"
    elif code == "ADM3" and district and taluka:
        level = "T"
    elif kind == "P" and state == MAHARASHTRA and district and taluka and code not in ("PPLQ", "PPLH"):
        level = "V"
    else:
        continue
    names = [re.sub(r" (Division|District)$", "", plain)] + ([] if plain == name else [name]) + others.split(",")
    if level == "D" and state == MAHARASHTRA:
        names += RENAMED.get(names[0], [])
    names = list(dict.fromkeys(n for n in names if n and readable.match(n)))
    if names:
        rows.append((level, state, district, taluka if level != "D" else "", f"{float(lat):.3f}", f"{float(lon):.3f}", "|".join(names)))

rows.sort(key=lambda r: ("DTV".index(r[0]), r[1:4], r[6]))
with open(sys.argv[2], "w", encoding="utf-8", newline="\n") as out:
    out.write("# Places from https://www.geonames.org, licence CC BY 4.0, shortened by tools/make_places.py\n")
    out.write("# level (district, taluka, village), state, district, taluka, latitude, longitude, names\n")
    for row in rows:
        out.write("\t".join(row) + "\n")
print(len(rows), "places")
