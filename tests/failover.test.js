const fs=require('fs'),vm=require('vm'),assert=require('assert');
const root=process.argv[2];
const log=[];
class WS{constructor(u){this.u=u;log.push(u);setTimeout(()=>{ if(u.includes('dead')) this.onerror&&this.onerror(); else this.onmessage({data:JSON.stringify({t:'hello',id:1})});},5)}close(){} send(){}}
const store={};
const ctx={window:{ONLINE_URLS:['wss://dead.x','wss://ok.x']},WebSocket:WS,setTimeout,clearTimeout,JSON,Date,Error,Promise,Array,String,Math,
 localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},
 fetch:async(u)=>{log.push('F '+u);if(u.includes('dead'))return{ok:false};return{ok:true,json:async()=>({max:12,servers:[]})}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(root+'/www/online.js','utf8'),ctx);
(async()=>{
 const O=ctx.window.OnlineNet;
 const l=await O.list(); assert.strictEqual(l.max,12);
 assert.ok(log.some(x=>x.startsWith('F https://ok.x')),'list failover');
 log.length=0;
 const r=await O.join('airport','tdm',1); assert.strictEqual(r.role,'client');
 assert.ok(log[0].startsWith('wss://ok.x'),'remembered good relay: '+log[0]);
 console.log('failover OK', JSON.parse(store.tu_relay_i).i);
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
