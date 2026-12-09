// دخول لاعب أثناء المباراة (أونلاين): المضيف بدأ لوحده، وبعدين ناس بتدخل
const {mkWorld,pump,reset}=require('./sim.js');const assert=require('assert');
reset();
const H=mkWorld(0,'Host',0),A=mkWorld(1,'Ali',1),C=mkWorld(2,'Zed',0);
const P=[{id:0,name:'Host',team:0}];
for(const x of [H,A,C])x.L.players=P; // نفس المصفوفة = قايمة المضيف
H.L.online=true;
H.run('NT.hostGo()');pump();
assert.strictEqual(H.get('NT.on'),true,'المضيف بدأ لوحده');
const frame=()=>{for(const x of [H,A,C])if(x.get('NT.on'))x.run('tdmUpdate(.05)');pump()};
const join=(w,p)=>{P.push(p);H.run(`NT.lateJoin(${JSON.stringify(p)})`);pump()};
join(A,{id:1,name:'Ali',team:1});
assert.strictEqual(A.get('NT.on'),true,'Ali دخل المباراة');
join(C,{id:2,name:'Zed',team:0});
assert.strictEqual(C.get('NT.on'),true,'Zed دخل المباراة');
for(let i=0;i<30;i++){H.run('pos.x+=.2');A.run('pos.z+=.2');frame()}
assert.strictEqual(H.get("E.map(o=>o.nm).join()"),'Ali','المضيف شايف Ali عدو');
assert.strictEqual(H.get("AL.map(o=>o.nm).join()"),'Zed','المضيف شايف Zed زميل');
assert.deepStrictEqual(A.get("E.map(o=>o.nm).sort().join()"),'Host,Zed','Ali شايف التانيين (حتى اللي دخل بعده)');
assert.ok(A.log.some(l=>l.includes('Zed انضم')),'Ali اتبلّغ إن Zed انضم');
// لاعب يفصل والمباراة تكمّل (أونلاين)
P.splice(1,1);H.run('NT.onDrop(1)');pump();
assert.strictEqual(H.get('st'),'play','المباراة كملت بعد خروج لاعب');
P.splice(1,1);H.run('NT.onDrop(2)');pump();
assert.strictEqual(H.get('st'),'play','وحتى لو المضيف بقى لوحده');
console.log('latejoin OK');
