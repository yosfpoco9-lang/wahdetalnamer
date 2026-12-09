// وضع العلم أونلاين: المضيف هو المرجع (التقاط/إسقاط/إرجاع/استيلاء) وكل لاعب بيشوف «علمنا/علمهم» صح
const {mkWorld,pump,reset}=require('./sim.js');const assert=require('assert');
reset();
const H=mkWorld(0,'Host',0),A=mkWorld(1,'Ali',1),B=mkWorld(2,'Sara',0),Z=mkWorld(3,'Zed',0);
const P=[{id:0,name:'Host',team:0},{id:1,name:'Ali',team:1},{id:2,name:'Sara',team:0}];
for(const x of [H,A,B,Z])x.L.players=P;
H.L.online=true;
const ALL=[H,A,B];
H.run("selectedMode='ctf'");H.run('NT.hostGo()');pump();
const frames=(n=8,ws=ALL)=>{for(let i=0;i<n;i++){for(const x of ws)if(x.get('NT.on'))x.run('tdmUpdate(.05)');pump()}};
const T=(n,f)=>{try{f();console.log('PASS',n)}catch(e){console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};
const HOME0=[-58,58],HOME1=[50,-50];
frames(4);
T('الكل دخل وضع العلم والقواعد صح',()=>{
  for(const x of ALL){assert.strictEqual(x.get('CT'),1,x.name+' CT');assert.strictEqual(x.get('NT.on'),true)}
  assert.deepStrictEqual([H.get('CF[0].home.x'),H.get('CF[0].home.z')],HOME0,'علم المضيف عند قاعدته');
  assert.deepStrictEqual([A.get('CF[0].home.x'),A.get('CF[0].home.z')],HOME1,'علمنا عند Ali = قاعدة الفريق التاني');
  assert.deepStrictEqual([A.get('CF[1].home.x'),A.get('CF[1].home.z')],HOME0,'علم العدو عند Ali');
});
// Ali (فريق 1) يروح لعلم الفريق 0
A.run(`pos.x=${HOME0[0]};pos.z=${HOME0[1]}`);frames(10);
T('Ali أخد علم العدو (عند الكل)',()=>{
  assert.strictEqual(A.get("CF[1].c"),'me');
  assert.ok(H.get("CF[0].c")&&H.get("CF[0].c").nm==='Ali','المضيف شايف علمه مع Ali');
  assert.ok(B.get("CF[0].c")&&B.get("CF[0].c").nm==='Ali','Sara شايفة علمها مع Ali');
});
// يرجع قاعدته ويستولي
A.run(`pos.x=${HOME1[0]};pos.z=${HOME1[1]}`);frames(10);
T('Ali استولى: نقطة لفريقه والعلم رجع',()=>{
  assert.strictEqual(A.get('cA'),1,'Ali');assert.strictEqual(A.get('cB'),0);
  assert.strictEqual(H.get('cB'),1,'المضيف');assert.strictEqual(H.get('cA'),0);
  assert.strictEqual(B.get('cB'),1,'Sara');
  assert.strictEqual(H.get('CF[0].atHome'),true);assert.strictEqual(H.get('CF[0].c'),null);
  assert.strictEqual(A.get('CF[1].c'),null);
});
// Ali ياخد العلم تاني ويموت: العلم يقع (المدافعين بعاد عن العلم علشان ما يرجّعوهوش فورًا)
H.run('pos.x=-20;pos.z=20');B.run('pos.x=-20;pos.z=20');frames(3);
A.run(`pos.x=${HOME0[0]};pos.z=${HOME0[1]}`);frames(10);
assert.strictEqual(A.get("CF[1].c"),'me');
A.run('hp=0');frames(6);
T('موت الحامل: العلم وقع عند الكل',()=>{
  assert.strictEqual(H.get('CF[0].c'),null);assert.strictEqual(H.get('CF[0].atHome'),false,'المضيف');
  assert.strictEqual(B.get('CF[0].atHome'),false,'Sara');
  assert.strictEqual(A.get('CF[1].c'),null,'Ali');
});
// Sara تلمس علمها الواقع فيرجع
B.run(`pos.x=${HOME0[0]};pos.z=${HOME0[1]}`);frames(8);
T('زميل لمس العلم الواقع: رجع القاعدة',()=>{assert.strictEqual(H.get('CF[0].atHome'),true);assert.strictEqual(B.get('CF[0].atHome'),true);assert.strictEqual(A.get('CF[1].atHome'),true)});
// لاعب بيدخل متأخر وحامل العلم موجود
A.run('hp=100;respawn()');frames(3);
A.run(`pos.x=${HOME0[0]};pos.z=${HOME0[1]}`);frames(10);
P.push({id:3,name:'Zed',team:0});H.run('NT.lateJoin({id:3,name:"Zed",team:0})');pump();
frames(4,[H,A,B,Z]);
T('اللاعب المتأخر شاف مين شايل العلم والنتيجة',()=>{
  assert.strictEqual(Z.get('CT'),1);
  assert.ok(Z.get("CF[0].c")&&Z.get("CF[0].c").nm==='Ali','Zed شايف علم فريقه مع Ali');
  assert.strictEqual(Z.get('cB'),1,'Zed شايف نقطة العدو');
});
// 3 استيلاءات = نهاية الجولة
for(let i=0;i<3;i++){A.run(`pos.x=${HOME1[0]};pos.z=${HOME1[1]}`);frames(8,[H,A,B,Z]);A.run(`pos.x=${HOME0[0]};pos.z=${HOME0[1]}`);frames(8,[H,A,B,Z])}
A.run(`pos.x=${HOME1[0]};pos.z=${HOME1[1]}`);frames(10,[H,A,B,Z]);
T('الجولة خلصت لما فريق وصل 3',()=>{assert.strictEqual(H.get('st'),'over');assert.strictEqual(A.get('st'),'over');assert.ok(A.get('cA')>=3)});
