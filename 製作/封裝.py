"""將本機引擎、程序化幾何和介面打成可離線執行的單檔。"""
from pathlib import Path
import re
base=Path(__file__).resolve().parents[1]
src=base/'製作/原始碼'
html=(src/'index.html').read_text()
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(src/'style.css').read_text()+'</style>')
def inline(m):
 return '<script>\n'+(src/m[1]).read_text().replace('</script','<\\/script')+'\n</script>'
html=re.sub(r'<script src="([^"]+)"></script>',inline,html)
out=base/'遊戲/index.html'
tmp=out.with_suffix('.tmp');tmp.write_text(html);tmp.replace(out)
print(out.stat().st_size)
