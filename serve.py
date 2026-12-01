"""Runs the site on this computer, and on the Wi-Fi so phones can open it too.

    python serve.py

Every response tells the browser not to keep a copy, so a refresh always shows the
latest files. Besides the site's own files the server answers three things, which
the Personalise sheet uses:

- GET /server-info: this computer's Wi-Fi address, so links made here as
  "localhost" use an address other phones on the same Wi-Fi can open.
- POST /photos and POST /songs: a photo or song to keep (in photos/shared and
  music/shared), for when no Cloudinary account is set up. Links then play or show
  it for anyone opening them on the same Wi-Fi.
"""
import functools
import json
import secrets
import socket
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 5180
SITE = Path(__file__).parent


def is_photo(ending, data):
    if ending == ".jpg":
        return data.startswith(b"\xff\xd8\xff")
    if ending == ".png":
        return data.startswith(b"\x89PNG")
    return data[:4] == b"RIFF" and data[8:12] == b"WEBP"


def is_song(ending, data):
    if ending == ".mp3":
        # Either a tag at the front, or straight into an audio frame
        return data[:3] == b"ID3" or (data[0] == 0xFF and data[1] & 0xE0 == 0xE0)
    if ending == ".m4a":
        return data[4:8] == b"ftyp"
    if ending == ".aac":
        return data[0] == 0xFF and data[1] & 0xF0 == 0xF0
    if ending == ".ogg":
        return data[:4] == b"OggS"
    return data[:4] == b"RIFF" and data[8:12] == b"WAVE"


# For each upload address: where files go, the largest allowed, the accepted types
# with the file ending each is saved under, and a check that the bytes really are one
UPLOADS = {
    "/photos": {
        "folder": SITE / "photos" / "shared",
        "largest": 10 * 1024 * 1024,  # the page shrinks photos well below this
        "types": {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"},
        "check": is_photo,
    },
    "/songs": {
        "folder": SITE / "music" / "shared",
        "largest": 25 * 1024 * 1024,
        "types": {
            "audio/mpeg": ".mp3",
            "audio/mp3": ".mp3",
            "audio/mp4": ".m4a",
            "audio/x-m4a": ".m4a",
            "audio/aac": ".aac",
            "audio/ogg": ".ogg",
            "audio/opus": ".ogg",  # WhatsApp audio; the same container as .ogg
            "audio/wav": ".wav",
            "audio/x-wav": ".wav",
            "audio/wave": ".wav",
        },
        "check": is_song,
    },
}


def wifi_address():
    """This computer's address on the local network, or None when offline.

    Opening a UDP socket "towards" an outside address makes the system pick the
    network it would use, without sending anything.
    """
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        try:
            probe.connect(("8.8.8.8", 80))
            return probe.getsockname()[0]
        except OSError:
            return None


class Handler(SimpleHTTPRequestHandler):
    # Android reads the app manifest only when it is labelled as one
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".webmanifest": "application/manifest+json"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, answer):
        body = json.dumps(answer).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path != "/server-info":
            return super().do_GET()
        address = wifi_address()
        self.send_json({"address": f"http://{address}:{PORT}/" if address else None, "photos": True, "songs": True})

    def do_POST(self):
        upload = UPLOADS.get(self.path)
        if not upload:
            return self.send_error(404)
        kind = self.headers.get("Content-Type", "").split(";")[0].strip().lower()
        size = int(self.headers.get("Content-Length") or 0)
        ending = upload["types"].get(kind)
        if not ending:
            return self.send_error(415, "That type of file is not accepted here")
        if not 12 <= size <= upload["largest"]:
            return self.send_error(413, "File too large")
        data = self.rfile.read(size)
        if not upload["check"](ending, data):
            return self.send_error(415, "The file does not match its type")
        upload["folder"].mkdir(parents=True, exist_ok=True)
        name = secrets.token_urlsafe(9) + ending  # unguessable, so only links that name it can use it
        (upload["folder"] / name).write_bytes(data)
        self.send_json({"id": name})


if __name__ == "__main__":
    print(f"Site running at http://localhost:{PORT}/  (on the Wi-Fi: http://{wifi_address()}:{PORT}/)")
    ThreadingHTTPServer(("", PORT), functools.partial(Handler, directory=str(SITE))).serve_forever()
