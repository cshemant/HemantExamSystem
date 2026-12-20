const fs = require('node:fs');
const {spawn} = require('node:child_process');
const path = require('node:path');
const project = JSON.parse(fs.readFileSync('/project/project.json','utf8'));
const n = project.experiment;
const entry = project.entry || (n===6?'queries.sql':'app.js');
const cwd = fs.mkdtempSync('/tmp/lab-');
for (const [name,content] of Object.entries(project.files)) fs.writeFileSync(path.join(cwd,name),content);
fs.symlinkSync('/opt/lwh/node_modules',path.join(cwd,'node_modules'));
function sql() {
  const {DatabaseSync} = require('node:sqlite');
  const db=new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE Departments(id INTEGER PRIMARY KEY, name TEXT); CREATE TABLE Students(id INTEGER PRIMARY KEY, name TEXT, department_id INTEGER, marks INTEGER); INSERT INTO Departments VALUES(1,'CSE'),(2,'AIDS'); INSERT INTO Students VALUES(1,'Aman',1,85),(2,'Neha',1,72),(3,'Ravi',2,65),(4,'Meera',2,92);`);
  // Basic SQL statements; quoted semicolons and comments are retained.
  const chunks=project.files[entry].match(/(?:'[^']*(?:''[^']*)*'|"[^"]*(?:""[^"]*)*"|--[^\n]*|\/\*[\s\S]*?\*\/|[^;'"/\-]|[/-](?![/*-]))+;?|;/g)||[];
  for(const chunk of chunks) {const q=chunk.trim(); if(!q || q===';' || !q.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g,'').trim())continue; const stmt=db.prepare(q); const cols=stmt.columns(); console.log('\nSQL: '+q); if(cols.length)console.table(stmt.all());else console.log(stmt.run());}
  db.close();
}
const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function main() {
  if(n===6){sql();return;}
  if(n===4)console.log('[Live fixed-endpoint GET via controlled bridge]');
  const args=n===4?['--require','/opt/lwh/bridge.cjs',entry]:[entry];
  const child=spawn(process.execPath,args,{cwd,stdio:['ignore','inherit','inherit']});
  let finished=false;
  const done=new Promise(resolve=>{child.once('exit',(code,signal)=>{finished=true;resolve(code??1);});child.once('error',()=>{finished=true;resolve(1);});});
  try {
    if(n===0||n===1||n===5){
      let ready=false;
      for(let i=0;i<30;i++){if(finished)break;try{const res=await fetch('http://127.0.0.1:3000/',{signal:AbortSignal.timeout(300)});await res.arrayBuffer();ready=true;break;}catch{await pause(100);}}
      if(!ready){if(n===0){const code=await done;if(code!==0)throw Error('Program exited with code '+code);return;}throw Error('Server did not respond on port 3000.');}
      for(const route of n===5?['/','/students']:['/']){const res=await fetch('http://127.0.0.1:3000'+route,{signal:AbortSignal.timeout(2000)});const body=await res.text();console.log(`GET ${route} → HTTP ${res.status}\n${body}`);if(!res.ok)throw Error('Route returned an error.');}
      console.log('Server stopped after route testing.');
    }else{
      const code=await done; if(code!==0)throw Error('Program exited with code '+code);
      if(n===3){
        // Show bounded contents of new or changed regular text files, whatever their names.
        let shown=0;for(const name of fs.readdirSync(cwd)){
          if(!/\.(txt|csv|json)$/i.test(name))continue;
          const out=path.join(cwd,name);const stat=fs.lstatSync(out);
          if(!stat.isFile()||stat.size>16000)continue;
          const content=fs.readFileSync(out,'utf8');if(project.files[name]===content)continue;
          console.log('\n'+name+':\n'+content);if(++shown>=3)break;
        }
        if(!shown)console.log('No new or changed text file to display.');
      }
    }
  }finally{if(child.exitCode===null)child.kill('SIGKILL');}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
