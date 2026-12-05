import os,subprocess,sys,wave,pathlib
sys.path.insert(0,"/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import dynamic_credential_entry
BIN=os.path.expanduser("~/workspace/overnight/gemini-api-cli/bin/gemini-api")
text=pathlib.Path.home().joinpath("workspace/overnight/longtail-guard/.build-demo/narration.txt").read_text().strip()
surr=dynamic_credential_entry("custom.google-gemini-cli")["surrogate"].strip()
env=dict(os.environ);env["GEMINI_API_KEY"]=surr;env["NO_PROXY"]="localhost,127.0.0.1"
out=os.path.expanduser("~/workspace/overnight/longtail-guard/.build-demo/narration.wav")
p=subprocess.run([BIN,"tts",text,"--language","en-US","--style","clear confident product demo narration, steady pace","--out",out],env=env,capture_output=True,text=True,timeout=300)
print(p.returncode,(p.stdout or "")[:300],(p.stderr or "")[:500])
if os.path.exists(out):
    with wave.open(out,"rb") as w: print(round(w.getnframes()/w.getframerate(),2),"s")
