"""Merge the owner/leader research files (owners_*.json) into data/owners.json and map them onto the card names.

    python3 merge_owners.py <dir with owners_*.json>
Each entry keeps the researcher's text as written; facts the researcher marked unverified stay marked.
"""
import json, sys, glob
from pathlib import Path
src = Path(sys.argv[1])
merged = {}
for f in sorted(glob.glob(str(src / "owners_*.json"))):
    for k, v in json.load(open(f)).items():
        if k.startswith("_") or not isinstance(v, dict):
            continue
        srcs = v.get("sources") or []
        if isinstance(srcs, str):
            srcs = [{"title": srcs, "url": "", "date": ""}]
        merged[k] = {f: (v.get(f) if isinstance(v.get(f), str) else json.dumps(v.get(f), ensure_ascii=False) if v.get(f) is not None else "not found")
                     for f in ["hq_country", "main_plants", "listed", "owners", "ceo", "chair", "control"]}
        merged[k]["sources"] = [{"title": s.get("title", ""), "url": s.get("url", ""), "date": s.get("date", "")} for s in srcs if isinstance(s, dict)]
# card holder name -> research names
ALIAS = {
 "Shin-Etsu": ["Shin-Etsu Chemical"], "SUMCO": ["SUMCO"], "Siltronic": ["Siltronic"], "SK Siltron": ["SK Siltron"], "GlobalWafers": ["GlobalWafers"],
 "Sibelco and The Quartz Corp (Spruce Pine)": ["Sibelco", "The Quartz Corp"],
 "TOK, JSR and Shin-Etsu": ["Tokyo Ohka Kogyo (TOK)", "JSR Corporation", "Shin-Etsu Chemical"], "JX Advanced Metals": ["JX Advanced Metals"],
 "Wacker, Hemlock and Tokuyama": ["Wacker Chemie", "Hemlock Semiconductor", "Tokuyama"],
 "ASML": ["ASML"], "Applied Materials": ["Applied Materials"], "Lam Research": ["Lam Research"], "KLA": ["KLA"], "Canon and Nikon": ["Canon", "Nikon"],
 "Advantest": ["Advantest"], "Teradyne and others": ["Teradyne"], "Hanmi Semiconductor": ["Hanmi Semiconductor"],
 "Synopsys and Cadence": ["Synopsys", "Cadence Design Systems"], "Synopsys": ["Synopsys"], "Cadence": ["Cadence Design Systems"],
 "Siemens EDA": ["Siemens AG"], "Arm": ["Arm Holdings"],
 "Chinese makers (Naura, AMEC, Piotech)": ["Naura Technology", "AMEC (Advanced Micro-Fabrication Equipment)", "Piotech"],
 "TSMC": ["TSMC"], "Samsung Foundry": ["Samsung Electronics"], "Samsung": ["Samsung Electronics"], "SMIC": ["SMIC"],
 "SK hynix": ["SK hynix"], "SK hynix (incl. Solidigm)": ["SK hynix"], "Micron": ["Micron"], "YMTC": ["YMTC (Yangtze Memory)"],
 "ASE / SPIL": ["ASE Technology"], "Amkor": ["Amkor Technology"], "JCET": ["JCET Group"], "Tongfu": ["Tongfu Microelectronics"],
 "Powertech": ["Powertech Technology"], "Ibiden": ["Ibiden"], "Nvidia": ["Nvidia"], "InfiniBand (Nvidia)": ["Nvidia"], "Huawei": ["Huawei"],
 "T-Head (Alibaba)": ["Alibaba Group (owner of T-Head)"], "Cambricon": ["Cambricon"], "Kunlunxin": ["Kunlunxin"],
 "Hygon": ["Hygon Information Technology"], "Broadcom and Marvell": ["Broadcom", "Marvell Technology"],
 "Ethernet (Celestica, Nvidia, Arista, Cisco)": ["Celestica", "Nvidia", "Arista Networks", "Cisco Systems"],
 "Asia Vital Components": ["Asia Vital Components"], "Delta Electronics": ["Delta Electronics"],
 "Amazon AWS": ["Amazon"], "Amazon": ["Amazon"], "Microsoft Azure": ["Microsoft"], "Microsoft": ["Microsoft"],
 "Google Cloud": ["Alphabet"], "Alphabet": ["Alphabet"], "Meta": ["Meta Platforms"],
 "GE Vernova, Siemens Energy, Mitsubishi Heavy": ["GE Vernova", "Siemens Energy (now branded Omterra)", "Mitsubishi Heavy Industries"],
 "Kazakhstan (Kazatomprom)": ["Kazatomprom"], "Canada (Cameco …)": ["Cameco"], "Rosatom": ["Rosatom"], "Urenco": ["Urenco"],
 "CNNC": ["CNNC (China National Nuclear Corporation)", "CNNC"], "Orano": ["Orano"], "Hyosung Heavy Industries": ["Hyosung Heavy Industries"],
}
alias = {k: [n for n in v if n in merged] for k, v in ALIAS.items()}
alias = {k: v for k, v in alias.items() if v}
json.dump({"as_of": "2026-12-21", "companies": merged, "alias": alias}, open(Path(__file__).parent / "data/owners.json", "w"), ensure_ascii=False, indent=1)
print(len(merged), "companies;", len(alias), "card names linked; missing:", sorted({n for v in ALIAS.values() for n in v} - set(merged)))
