import json,sys,urllib.request,urllib.error,pathlib
sys.path.insert(0,"/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request
text=pathlib.Path.home().joinpath("workspace/overnight/longtail-guard/.build-demo/narration.txt").read_text()
payload=json.dumps({"model":"heygen-voice-1-turbo-free","voice_id":"330290724a1b470fb63153f34d4c0183","text":text,"language":"en"}).encode()
req=urllib.request.Request("https://api.heygen.com/v3/models/audio/tts",data=payload,method="POST")
req.add_header("Content-Type","application/json");req.add_header("User-Agent","Mozilla/5.0")
add_surrogate_to_request(req,"custom.heygen",allowed_hosts=["api.heygen.com"])
try:
    with urllib.request.build_opener().open(req,timeout=180) as r:
        body=json.loads(r.read());print(r.status,body.get("data",{}).get("duration"))
        url=body["data"]["audio_url"]
    audio=urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"}),timeout=120).read()
    out=pathlib.Path.home()/"workspace/overnight/longtail-guard/.build-demo/narration.wav";out.write_bytes(audio);print(len(audio))
except urllib.error.HTTPError as e:
    print(e.code,e.read().decode()[:500]);sys.exit(1)
