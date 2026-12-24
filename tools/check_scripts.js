process.on('uncaughtException',()=>{});process.on('unhandledRejection',()=>{});
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=process.argv[2];
function walk(d,o=[]){for(const f of fs.readdirSync(d)){if(f==='.git'||f==='node_modules')continue;const p=path.join(d,f);const s=fs.statSync(p);if(s.isDirectory())walk(p,o);else if(f.endsWith('.html'))o.push(p);}return o;}
let bad=0,pages=0;
for(const file of walk(root)){
  const html=fs.readFileSync(file,'utf8');
  const re=/<script\b([^>]*)>([\s\S]*?)<\/script>/gi;let m;const scripts=[];
  while((m=re.exec(html))){const attrs=m[1];if(/type=["']?(application\/ld\+json|application\/json|text\/template)/i.test(attrs))continue;
    const src=(attrs.match(/src=["']([^"']+)["']/)||[])[1];
    if(src){ if(/^https?:|^\/\//.test(src))continue; let p=src.split('?')[0]; p=p.startsWith('/')?path.join(root,p):path.join(path.dirname(file),p); if(!fs.existsSync(p)){p=path.join(root,src.split('?')[0].replace(/^\.\.\//g,''));} if(fs.existsSync(p)) scripts.push({name:src,code:fs.readFileSync(p,'utf8')}); else scripts.push({name:src+' (MISSING)',code:''}); }
    else scripts.push({name:'inline',code:m[2]});}
  if(!scripts.length)continue; pages++;
  const ctx=vm.createContext({});
  for(const s of scripts){
    try{ new vm.Script(s.code,{filename:s.name}).runInContext(ctx,{timeout:50}); }
    catch(e){ if(e instanceof SyntaxError || (e && e.name==='SyntaxError') || /already been declared/.test(e.message)){bad++;console.log(path.relative(root,file),'|',s.name,'|',e.message);} }
  }
}
console.log('pages',pages,'syntax/redeclare errors',bad);
