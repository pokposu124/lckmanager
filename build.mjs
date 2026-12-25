import fs from 'node:fs'
const read=p=>fs.readFileSync(p,'utf8')
fs.mkdirSync('dist/server',{recursive:true})
fs.cpSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.cpSync('public','dist/client',{recursive:true})
let photos=Object.fromEntries(fs.readdirSync('public/players').map(f=>[f.split('.')[0],f]))
fs.writeFileSync('dist/client/index.html',read('public/index.html').replace('encodeURIComponent(p.name)',JSON.stringify(photos)+'[p.name]'))
const imports=s=>s.replace(/^import (\{.*?\}) from '\.\/(\w+).mjs'/gm,'const $1=modules.$2;')
let code='const modules={};\n'
for(const name of ['roster','cap','data','fans','duos','career','market','patch','manager','season','cup']){
 const src=imports(read('public/'+name+'.mjs'))
 const names=[...src.matchAll(/export (?:function|const) (\w+)/g)].map(x=>x[1])
 code+='modules.'+name+'=(()=>{\n'+src.replace(/^export /gm,'')+'\nreturn {'+names+'}})();\n'
}
const server=read('server.mjs').replace(/\r/g,'')
code+=imports(server.split('const file=')[0].replace(/^import .*node:.*$/gm,''))+
'export default {fetch(req,env){return handle(req,env,0)}};async function handle(req,env,attempt){\n'+
server.slice(server.indexOf('function upgradeTeams'),server.indexOf('if(!db.s.windows')).replace(/^ fs\..*$/gm,'')+
read('storage.txt')+
server.slice(server.indexOf(' if(db.kicked?'),server.indexOf(' }catch{res.writeHead')).replace(' expire()','').replace(/^ fs\..*$/gm,'').replace('res.writeHead(410);return res.end()','return new Response(null,{status:410})').replace('save(updated)','save(updated);await persist()').replace('save(fresh)','save(fresh);await persist()').replace('save(next)','save(next);await persist()').replace('save(d)','save(d);await persist()').replace(/req.headers\['x-version'\]/g,"req.headers.get('x-version')").replace('res.writeHead(204);return res.end()','return new Response(null,{status:204})').replace(/^ res.setHeader.*$/gm,'').replace('res.end(JSON.stringify(','return Response.json(').replace('Object.values(users)}))',"Object.values(users)},{headers:{'Cache-Control':'no-store'}})")+
` }catch(e){if(e.message==="retry-version"&&attempt<4)return handle(new Request(req.url,{method:req.method,headers:req.headers,body:req.method==="POST"?JSON.stringify(payload):undefined}),env,attempt+1);return new Response(null,{status:409})}}`
fs.writeFileSync('dist/server/index.js',code)
