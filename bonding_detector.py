#!/usr/bin/env python3
"""
كشف دمج الخطوط (Line Bonding) لمشتركي PPPoE على راوترات MikroTik CCR.

يسحب الجلسات الفعالة (/ppp/active) من كل راوتر عبر API (8728/8729)
ويقارن كل زوج من الحسابات بأربعة مؤشرات:
  1. MAC متسلسلة (نفس الراوتر بأكثر من WAN)          40 نقطة
  2. نفس الواجهة / VLAN / السكتر                       20 نقطة
  3. دخول متزامن (فرق وقت الاتصال قليل)               20 نقطة
  4. نفس الحساب مكرر أو نفس الـ MAC بأكثر من حساب      100 نقطة
النتيجة: >=70 اشتباه قوي، 40-69 يحتاج فحص.

الاستخدام:
  python3 bonding_detector.py --config routers.json
  python3 bonding_detector.py --demo
"""
import argparse, csv, json, re, sys
from dataclasses import dataclass
from datetime import datetime
from itertools import combinations

MAC_GAP = 4          # أقصى فرق بين MACين حتى تعتبر متسلسلة
SYNC_SECONDS = 15    # أقصى فرق بوقت الدخول حتى يعتبر متزامن


@dataclass
class Session:
    router: str
    user: str
    mac: str
    ip: str
    interface: str
    uptime_s: int


def parse_uptime(s: str) -> int:
    """'1w2d3h4m5s' -> ثواني"""
    mult = {"w": 604800, "d": 86400, "h": 3600, "m": 60, "s": 1}
    return sum(int(n) * mult[u] for n, u in re.findall(r"(\d+)([wdhms])", s or ""))


def mac_int(mac: str):
    h = re.sub(r"[^0-9a-fA-F]", "", mac or "")
    return int(h, 16) if len(h) == 12 else None


def fetch_sessions(r: dict) -> list:
    from librouteros import connect  # pip install librouteros
    api = connect(host=r["host"], username=r["user"], password=r["password"],
                  port=r.get("port", 8728))
    out = []
    for a in api.path("ppp", "active"):
        out.append(Session(r["name"], a.get("name", ""), a.get("caller-id", ""),
                           a.get("address", ""), a.get("interface", "") or a.get("service", ""),
                           parse_uptime(a.get("uptime", ""))))
    api.close()
    return out


def analyze(sessions: list) -> list:
    findings = []
    for a, b in combinations(sessions, 2):
        score, reasons = 0, []
        if a.user == b.user:
            score += 100; reasons.append("نفس الحساب بأكثر من جلسة")
        ma, mb = mac_int(a.mac), mac_int(b.mac)
        if ma is not None and mb is not None:
            if ma == mb and a.user != b.user:
                score += 100; reasons.append("نفس الـ MAC بحسابين")
            elif 0 < abs(ma - mb) <= MAC_GAP:
                score += 40; reasons.append(f"MAC متسلسلة ({a.mac} / {b.mac})")
        if not reasons:
            continue  # بدون مؤشر جهاز، التزامن والمكان وحدهم ما يكفون
        if a.router == b.router and a.interface and a.interface == b.interface:
            score += 20; reasons.append(f"نفس الواجهة {a.interface}")
        if abs(a.uptime_s - b.uptime_s) <= SYNC_SECONDS:
            score += 20; reasons.append("دخول متزامن")
        status = "اشتباه قوي" if score >= 70 else "يحتاج فحص" if score >= 40 else "طبيعي"
        findings.append({"user_1": a.user, "user_2": b.user,
                         "router_1": a.router, "router_2": b.router,
                         "mac_1": a.mac, "mac_2": b.mac,
                         "ip_1": a.ip, "ip_2": b.ip,
                         "score": min(score, 100), "status": status,
                         "reasons": " | ".join(reasons)})
    return sorted(findings, key=lambda f: -f["score"])


def demo_sessions():
    return [
        Session("CCR-1", "ali01", "D4:CA:6D:11:22:A1", "10.0.0.5", "vlan100", 3600),
        Session("CCR-1", "ali02", "D4:CA:6D:11:22:A2", "10.0.0.6", "vlan100", 3605),
        Session("CCR-2", "omar", "48:8F:5A:00:00:10", "10.1.0.9", "vlan200", 500),
        Session("CCR-2", "omar", "48:8F:5A:00:00:10", "10.1.0.10", "vlan201", 90000),
        Session("CCR-1", "zaid", "B8:69:F4:AA:BB:CC", "10.0.0.7", "vlan101", 7200),
    ]


def main():
    p = argparse.ArgumentParser(description="Line Bonding Detector")
    p.add_argument("--config", help="ملف JSON بقائمة الراوترات")
    p.add_argument("--demo", action="store_true", help="تشغيل ببيانات تجريبية")
    p.add_argument("--out", default="bonding_evidence.csv", help="ملف سجل الأدلة")
    args = p.parse_args()

    if args.demo:
        sessions = demo_sessions()
    elif args.config:
        sessions = []
        for r in json.load(open(args.config, encoding="utf-8")):
            try:
                sessions += fetch_sessions(r)
                print(f"[OK] {r['name']}")
            except Exception as e:
                print(f"[FAIL] {r['name']}: {e}", file=sys.stderr)
    else:
        p.error("استخدم --config أو --demo")

    findings = analyze(sessions)
    print(f"\nعدد الجلسات: {len(sessions)}  |  حالات مشتبهة: {len(findings)}\n")
    for f in findings:
        print(f"[{f['status']} {f['score']}] {f['user_1']}@{f['router_1']} <-> "
              f"{f['user_2']}@{f['router_2']} :: {f['reasons']}")

    if findings:
        new = not __import__("os").path.exists(args.out)
        with open(args.out, "a", newline="", encoding="utf-8-sig") as fh:
            w = csv.DictWriter(fh, fieldnames=["time"] + list(findings[0]))
            if new:
                w.writeheader()
            now = datetime.now().isoformat(timespec="seconds")
            for f in findings:
                w.writerow({"time": now, **f})
        print(f"\nالأدلة انحفظت في {args.out}")


if __name__ == "__main__":
    main()
