# gen_trial.py — trial.html = progress-late.html + 试用服务器地址 + 手机存的密码跟正式分开。  python3 gen_trial.py [/exec 网址]
import re, sys, pathlib
here = pathlib.Path(__file__).parent; import os; s = (here / os.environ.get('SRC', 'progress-late.html')).read_text(encoding='utf-8')
url = sys.argv[1] if len(sys.argv) > 1 else ''
if not url:
    old = re.search(r"var EXEC_URL = '([^']*)';", (here / 'trial.html').read_text(encoding='utf-8')); url = old.group(1) if old else ''
assert url == '' or re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec', url), url
s = s.replace('jrScanPin', 'jrTrialPin').replace('jrProgressMe', 'jrTrialMe').replace('jrProgressWait', 'jrTrialWait').replace('jrProgressPend', 'jrTrialPend').replace('jrProgressOpen', 'jrTrialOpen')
s = re.sub(r'<title>[^<]*</title>', '<title>记进度 · 两部手机试用（假学生）</title>', s, count=1)
s, n = re.subn(r"var EXEC_URL = '[^']*';", "var EXEC_URL = '%s';   // 试用服务器（假学生、假密码）" % url, s); assert n == 1
assert s.count('密码（跟扫描网页一样）') == 1; s = s.replace('密码（跟扫描网页一样）', '试用的假密码：2468，不要打真的密码')
assert 'jrScanPin' not in s and 'jrProgressWait' not in s and 'jrProgressPend' not in s and 'AKfycbxA_' not in s
out = os.environ.get('OUT', 'trial.html'); (here / out).write_text(s, encoding='utf-8', newline='\n'); print(out, 'url=' + (url or '（还没有）'))   # OUT=trial-min.html：最小版的试用页，不盖掉现在的 trial.html
