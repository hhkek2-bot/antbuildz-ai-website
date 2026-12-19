from pathlib import Path
import subprocess,json,fcntl,os,time,hashlib
OUT=Path('/Volumes/AI-Work/Projects/Antbuildz/antbuildz-ai-website/audit/2026-12-04'); CLI='/Users/kekheanhooi/Documents/ChatGPT/Browser Automation/tooling/node_modules/.bin/agent-browser'
SESSION='antbuildz-live-audit-20261204';PROFILE=OUT/'browser-profile';CONFIG=OUT/'browser-config.json';CONFIG.write_text(json.dumps({'headed':False,'idleTimeout':'10m'}))
BASE=[CLI,'--session',SESSION,'--config',str(CONFIG),'--profile',str(PROFILE),'--json']
LOCKDIR=Path('/Users/kekheanhooi/Library/Application Support/CodexSocialBrowser/locks')
def cli(*args,timeout=40):
 p=subprocess.run(BASE+list(args),text=True,capture_output=True,timeout=timeout)
 try:r=json.loads(p.stdout)
 except:r={'stdout':p.stdout,'stderr':p.stderr,'returncode':p.returncode}
 return r
if __name__=='__main__':
 locks=[];owned=False;receipt={'session':SESSION,'profile':str(PROFILE),'principal':'anonymous-public-antbuildz.ai','ownership':'launched','pid':None,'started':time.time()}
 try:
  for name in ['public-antbuildz-ai-audit.lock','profile-'+hashlib.sha256(str(PROFILE).encode()).hexdigest()[:24]+'.lock']:
   f=(LOCKDIR/name).open('a');fcntl.flock(f,fcntl.LOCK_EX|fcntl.LOCK_NB);locks.append(f)
  receipt['locks']=[f.name for f in locks];(OUT/'browser-ownership.json').write_text(json.dumps(receipt,indent=2))
  owned=True;r=cli('open','https://antbuildz.ai/');print(json.dumps(r),flush=True)
  info=cli('session','info');(OUT/'browser-session-info.json').write_text(json.dumps(info,indent=2));print(json.dumps(info),flush=True)
  ps=subprocess.run(['ps','-axo','pid,ppid,args'],capture_output=True,text=True).stdout
  receipt['processes']=[x for x in ps.splitlines() if str(PROFILE) in x];(OUT/'browser-ownership.json').write_text(json.dumps(receipt,indent=2));print('\n'.join(receipt['processes']),flush=True)
  print(json.dumps(cli('snapshot','-i')),flush=True)
  (OUT/'browser-ready').write_text('ready')
  # A bounded command queue keeps the process-held locks across model review and all operations.
  deadline=time.monotonic()+1200;seq=0
  while time.monotonic()<deadline:
   q=OUT/'browser-command.json'
   if q.exists():
    job=json.loads(q.read_text());seq=job['seq']
    if job.get('stop'):break
    result=cli(*job['args'],timeout=job.get('timeout',45));(OUT/f'browser-result-{seq}.json').write_text(json.dumps(result,indent=2));q.unlink()
   time.sleep(.25)
 finally:
  if owned:
   try:receipt['close']=cli('close',timeout=20)
   except Exception as e:receipt['close_error']=str(e)
   ps=subprocess.run(['ps','-axo','pid,ppid,args'],capture_output=True,text=True).stdout
   receipt['residual_processes']=[x for x in ps.splitlines() if str(PROFILE) in x];receipt['closed']=time.time();(OUT/'browser-cleanup.json').write_text(json.dumps(receipt,indent=2));print('CLEANUP',json.dumps(receipt),flush=True)
  for f in locks:fcntl.flock(f,fcntl.LOCK_UN);f.close()
