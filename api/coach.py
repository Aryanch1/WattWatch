"""WattWatch coach endpoint (Vercel Python serverless function).

POST /api/coach with {"kind": "hog"|"plan"|"message",
"appliances": [...], "rateCents": 17, "note": "..."} returns
{"message", "tips", "source": "live"|"demo"}.

Live route: Google Gemini (gemini-3.5-flash-lite) through the
OpenAI-compatible endpoint, key read server-side only from the
GEMINI_API_KEY environment variable. The key never ships in app
code. Without a key, or on any upstream failure, a clearly labelled
DEMO plain-words engine answers from the appliance data instead.
Estimates only: the coach always points back to the bill and meter.
"""

import json
import os
import re
import urllib.request
from http.server import BaseHTTPRequestHandler

GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
MODEL = "gemini-3.5-flash-lite"

TIPS = [
    "Check your bill for the real cents per kWh and put that rate in WattWatch; every number gets honest at once.",
    "Watts on the label are the maximum draw. If an appliance cycles on and off, lower its hours until the estimate matches your meter.",
    "Estimates only: check your bill and meter for the true numbers.",
]


def _num(value, default=0.0):
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def monthly_kwh(appliance):
    watts = max(0.0, _num(appliance.get("watts")))
    hours = max(0.0, _num(appliance.get("hoursPerDay")))
    days = max(0.0, _num(appliance.get("daysPerMonth")))
    standby_watts = max(0.0, _num(appliance.get("standbyWatts")))
    standby_hours = max(0.0, 24.0 - hours)
    return watts / 1000.0 * hours * days + standby_watts / 1000.0 * standby_hours * days


def standby_kwh(appliance):
    hours = max(0.0, _num(appliance.get("hoursPerDay")))
    days = max(0.0, _num(appliance.get("daysPerMonth")))
    standby_watts = max(0.0, _num(appliance.get("standbyWatts")))
    return standby_watts / 1000.0 * max(0.0, 24.0 - hours) * days


def _money(amount):
    return "$%.2f" % amount


def _clean_name(appliance):
    name = re.sub(r"^Demo:\s*", "", str(appliance.get("name") or "appliance"), flags=re.I).strip()
    return name or "appliance"


def demo_message(kind, appliances, rate_cents, note):
    rate = max(0.0, _num(rate_cents, 17.0)) / 100.0
    items = [a for a in appliances if isinstance(a, dict)]
    if not items:
        message = ("Add your first appliance and I can point at the biggest cost right away. "
                   "Start with whatever heats, cools, or runs all day.")
    else:
        total_kwh = sum(monthly_kwh(a) for a in items)
        total_cost = total_kwh * rate
        phantom_cost = sum(standby_kwh(a) for a in items) * rate
        hog = max(items, key=lambda a: monthly_kwh(a) * rate)
        hog_cost = monthly_kwh(hog) * rate
        if kind == "message":
            message = (
                "Hello, I have been tracking our electricity use at home. Our appliances add up to about "
                "%.0f kWh a month, roughly %s at %s cents per kWh, and the %s is the biggest part. "
                "Standby draw alone is about %s a month. Could we look at simple fixes together, like a "
                "switchable power strip, checking appliance settings, or servicing anything that runs hard? "
                "Happy to share the numbers. Thank you."
                % (total_kwh, _money(total_cost), _num(rate_cents, 17.0), _clean_name(hog), _money(phantom_cost))
            )
        elif kind == "plan":
            message = (
                "Your home adds up to about %s a month (%.0f kWh). Start with the %s at %s a month: "
                "fewer hours is the fastest lever. Then cut phantom load (%s a month) with a switchable "
                "power strip, check settings on anything that runs 8 or more hours a day, and read your "
                "meter once a week. Mark each step done in Actions."
                % (_money(total_cost), total_kwh, _clean_name(hog), _money(hog_cost), _money(phantom_cost))
            )
        else:
            share = int(round(100 * hog_cost / total_cost)) if total_cost > 0 else 0
            message = (
                "Your biggest energy hog is the %s: %s W for %s hours a day is about %s a month, "
                "roughly %d percent of your home estimate of %s. Phantom load across the home is %s "
                "a month. Estimates only; check your bill and meter for the true numbers."
                % (_clean_name(hog), hog.get("watts"), hog.get("hoursPerDay"),
                   _money(hog_cost), share, _money(total_cost), _money(phantom_cost))
            )
    if note and str(note).strip():
        message += " " + str(note).strip()
    return message


def live_message(kind, appliances, rate_cents, note, api_key):
    prompt = (
        "You are the WattWatch coach. Write plain, warm, practical words about home energy use. "
        "Kind: %s (hog = explain the biggest energy hog, plan = a short savings plan, "
        "message = a polite message to a landlord or roommates). Appliances JSON: %s. "
        "Rate cents per kWh: %s. Extra note: %s. "
        "Use the exact numbers from the data: monthly kWh is watts/1000 * hoursPerDay * daysPerMonth "
        "plus standby watts/1000 * max(0, 24 - hoursPerDay) * daysPerMonth. "
        "Always say estimates only and to check the bill and meter. No electrical safety advice "
        "beyond asking a qualified electrician. Reply with the message text only, under 160 words."
        % (kind, json.dumps(appliances), rate_cents, note or "")
    )
    body = json.dumps({
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.6,
    }).encode("utf-8")
    request = urllib.request.Request(
        GEMINI_URL,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": "Bearer " + api_key,
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        payload = json.loads(response.read().decode("utf-8"))
    return payload["choices"][0]["message"]["content"].strip()


class handler(BaseHTTPRequestHandler):
    def _send(self, status, payload):
        data = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(length) if length > 0 else b"{}"
            body = json.loads(raw.decode("utf-8") or "{}")
        except (ValueError, TypeError):
            body = {}
        kind = body.get("kind") if body.get("kind") in ("hog", "plan", "message") else "hog"
        appliances = body.get("appliances") if isinstance(body.get("appliances"), list) else []
        rate_cents = body.get("rateCents", 17)
        note = body.get("note") or ""
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if api_key:
            try:
                message = live_message(kind, appliances, rate_cents, note, api_key)
                if message:
                    self._send(200, {"message": message, "tips": TIPS, "source": "live"})
                    return
            except Exception:
                pass  # fall through to the labelled DEMO engine
        self._send(200, {"message": demo_message(kind, appliances, rate_cents, note),
                         "tips": TIPS, "source": "demo"})

    def do_GET(self):
        self._send(200, {"ok": True, "service": "wattwatch-coach", "model": MODEL,
                         "live": bool(os.environ.get("GEMINI_API_KEY", "").strip())})
