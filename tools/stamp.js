/* Gets a new version ready for phones:  node tools/stamp.js
   Raises the version number, once per merge, in both places it's written: VERSION in app.js, which shows on the opening screen, and CORE in sw.js.
   Then it writes SUMS in sw.js, a short fingerprint of every file, so phones can tell which files changed and whether they've got the right one.
   Run it last, after your changes. It's safe to run again. check.js says if it's needed. */
const fs=require('fs'),path=require('path'),at=f=>path.join(__dirname,'..',f),git=(...a)=>require('child_process').execFileSync('git',a,{cwd:at('.'),maxBuffer:1e8,stdio:['ignore','pipe','ignore']});
const sum=b=>require('crypto').createHash('sha256').update(b).digest('hex').slice(0,10),filesOf=sw=>new Function(sw.match(/const FILES=[\s\S]*?\];/)[0]+'return FILES')().filter(f=>f!=='./'),numOf=s=>+/brumby-core-(\d+)/.exec(s)?.[1];
/* a sw.js with the right SUMS in it. read gives a file's contents */
const stamp=(sw,read)=>sw.replace(/const SUMS=\{[\s\S]*?\};/,()=>`const SUMS={\n${filesOf(sw).map(f=>`'${f}':'${sum(read(f))}'`).join(',').replace(/((?:'[^']+':'\w+',){6})/g,'$1\n')}};`);
module.exports={stamp,sum,filesOf,numOf};
if(require.main===module){const base=process.env.BASE||'origin/main';let sw=fs.readFileSync(at('sw.js'),'utf8'),app=fs.readFileSync(at('app.js'),'utf8'),was;
  try{was=f=>{try{return git('show',`${base}:${f}`)}catch{return null}};if(!was('sw.js'))throw 0}catch{console.log(`Can't see ${base}, so there's nothing to count up from. Try: git fetch origin main`);process.exit(1)}
  const a=numOf(was('sw.js')),same=f=>was(f)?.equals(fs.readFileSync(at(f))),n=[...filesOf(sw),'sw.js'].every(same)?a:a+1;
  app=app.replace(/const VERSION=\d+;/,`const VERSION=${n};`);fs.writeFileSync(at('app.js'),app);sw=stamp(sw.replace(/brumby-core-\d+/,'brumby-core-'+n),f=>fs.readFileSync(at(f)));fs.writeFileSync(at('sw.js'),sw);
  console.log(n===a?`Nothing phones use has changed, so it's still version ${n}.`:`Version ${n} is ready. ${filesOf(sw).filter(f=>!same(f)).length} of ${filesOf(sw).length} files changed since version ${a}.`)}
