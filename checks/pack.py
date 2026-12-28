"""Generate the portable, offline edition from the human-readable source files."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import re


root = Path(__file__).resolve().parent.parent
html = (root / "index.html").read_text(encoding="utf-8")
pattern = r'  <script defer src="([a-z]+\.js)"></script>\n'
sources = re.findall(pattern, html)
assert sources[0] == "space.js" and sources[-1] == "game.js"
js = "\n".join((root / name).read_text(encoding="utf-8") for name in sources)
css = (root / "style.css").read_text(encoding="utf-8")
assert "</script" not in js.lower() and "</style" not in css.lower()
mark = b64encode((root / "mark.svg").read_bytes()).decode("ascii")
digest = b64encode(sha256(js.encode("utf-8")).digest()).decode("ascii")
html = re.sub(pattern, "", html)
html = html.replace("script-src 'self'", f"script-src 'sha256-{digest}'")
html = html.replace('href="mark.svg"', f'href="data:image/svg+xml;base64,{mark}"')
html = html.replace('src="mark.svg"', f'src="data:image/svg+xml;base64,{mark}"')
html = html.replace('<link rel="stylesheet" href="style.css">', f"<style>{css}</style>")
html = html.replace("</body>", f"<script>{js}</script>\n</body>")
assert "<script defer" not in html and html.count("<script>") == 1
# Keep existing file bookmarks fully offline, including their scene fragments.
outputs = [root / "ImmuneSimulator.html", root / "Lumen.html"]
if any(path.is_symlink() for path in outputs):
    raise ValueError("Refusing to write through a link")
for output in outputs:
    output.write_text(html, encoding="utf-8")
    print(output.name, len(html.encode("utf-8")), "bytes", sha256(output.read_bytes()).hexdigest())
