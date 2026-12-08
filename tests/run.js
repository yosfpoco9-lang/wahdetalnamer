const {mkWorld,pump,worlds}=require('./sim.js');
const assert=require('assert');
const players=[{id:0,name:'Host',team:0},{id:1,name:'Ali',team:1},{id:2,name:'Sara',team:0}];
const H=mkWorld(0,'Host',0),A=mkWorld(1,'Ali',1),B=mkWorld(2,'Sara',0);
for(const x of [H,A,B])x.L.players=players.map(p=>({...p}));
const all=[H,A,B];
const frame=(dt=.05)=>{for(const x of all){x.run(`tdmUpdate(${dt})`)}pump()};
let ok=0;const T=(n,f)=>{try{f();console.log('PASS',n);ok++}catch(e){console.log('FAIL',n,'\n  ',e.message);process.exitCode=1}};

// 1) بدء المباراة
H.run('NT.hostGo()');pump();
T('كل اللاعبين دخلوا المباراة',()=>{for(const x of all){assert.strictEqual(x.get('NT.on'),true,x.name+' on');assert.strictEqual(x.get('st'),'play',x.name+' st')}});
T('الوقت والنتيجة والإحصاءات اتظبطت',()=>{assert.strictEqual(H.get('mt'),600);assert.strictEqual(H.get('WIN'),30);assert.ok(H.get("ST['Ali']")&&H.get("ST['Sara']")&&H.get("ST['أنت']"))});
T('كل فريق بيبدأ من قاعدته',()=>{assert.strictEqual(H.get('pos.x')<0,true);assert.strictEqual(A.get('pos.x')>0,true);assert.strictEqual(B.get('pos.x')<0,true)});
T('البوتات متعملتش',()=>{for(const x of all)assert.strictEqual(x.get('E.length+AL.length'),0)});

// 2) مزامنة الحركة: كل واحد يتحرك
for(let i=0;i<40;i++){H.run('pos.x+=.2');A.run('pos.z+=.2;yaw=1.0');B.run('pos.x+=.1');frame()}
T('المضيف شايف Ali عدو وSara زميل',()=>{assert.strictEqual(H.get("E.map(o=>o.nm).join()"),'Ali');assert.strictEqual(H.get("AL.map(o=>o.nm).join()"),'Sara')});
T('Ali شايف Host وSara أعداء ومفيش زملاء',()=>{assert.deepStrictEqual(A.get("E.map(o=>o.nm).sort().join()"),'Host,Sara');assert.strictEqual(A.get('AL.length'),0)});
T('Sara شايفة Host زميل وAli عدو',()=>{assert.strictEqual(B.get("AL.map(o=>o.nm).join()"),'Host');assert.strictEqual(B.get("E.map(o=>o.nm).join()"),'Ali')});
T('مكان Ali عند المضيف قرّب من مكانه الحقيقي',()=>{const real=A.get('pos.z'),seen=H.get("E[0].g.position.z");assert.ok(Math.abs(real-seen)<1.5,real+' vs '+seen)});
T('اتجاه Ali بيوصل (yaw)',()=>{assert.ok(Math.abs(H.get('E[0].ty')-1.0)<.01)});

// 3) إصابات: Sara تضرب Ali 6 مرات (6×18=108)
for(let i=0;i<6;i++){B.run("dmgE(E[0],1,0,0)");}
pump();
T('Ali اتصاب والضرر وصل (والصحة نزلت)',()=>{assert.ok(A.get('hp')<=0,'hp='+A.get('hp'))});
T('Ali عارف مين ضربه',()=>{assert.strictEqual(A.get('NT.on')&&A.get('lastBy&&lastBy.nm'),'Sara')});
frame(); frame();
T('Ali مات وانعد قتل لفريق Sara/Host (0)',()=>{assert.strictEqual(A.get('dead'),1);assert.deepStrictEqual(JSON.parse(H.get('JSON.stringify(NT.on)'))&&H.get('kills'),1);assert.strictEqual(B.get('kills'),1);assert.strictEqual(A.get('sB'),1);assert.strictEqual(A.get('kills'),0)});
T('الجسم بتاع Ali اتشال من عند الكل',()=>{assert.strictEqual(H.get('E.length'),0);assert.strictEqual(B.get('E.length'),0);assert.strictEqual(H.get('DD.length'),1)});
T('جدول Sara: قتلة واحدة، Ali: موتة',()=>{assert.strictEqual(H.get("ST['Sara'].k"),1);assert.strictEqual(H.get("ST['Ali'].d"),1);assert.strictEqual(B.get('pk'),1)});
T('الـkill feed وصل للكل بنفس المعنى',()=>{assert.ok(H.log.includes('kill:Sara>Ali:0'));assert.ok(B.log.includes('kill:أنت>Ali:0'));assert.ok(A.log.includes('kill:Sara>أنت:1'))});
// ما يظهرش Ali تاني وهو ميت
for(let i=0;i<10;i++)frame();
T('Ali ميت ومش بيبعت حالة: ما ظهرش تاني',()=>{assert.strictEqual(H.get('E.length'),0)});

// 4) Ali يرجع
A.run('hp=100;respawn()');for(let i=0;i<20;i++)frame();
T('Ali رجع وظهر تاني عند Host (جنب قاعدة الأحمر)',()=>{assert.strictEqual(H.get('E.length'),1);assert.ok(H.get('E[0].tx')>0)});
T('Ali بيبدأ في قاعدته مش قاعدة الأزرق',()=>{assert.ok(A.get('pos.x')>30)});

// 5) قتل مباشر من العميل للمضيف (Ali يقتل Host)
for(let i=0;i<6;i++)A.run("dmgE(E.find(o=>o.nm=='Host'),1,0,0)");pump();
for(let i=0;i<3;i++)frame();
T('Host مات وانحسب لفريق Ali (النتيجة 1-1)',()=>{assert.strictEqual(H.get('dead'),1);assert.deepStrictEqual([H.get('kills'),H.get('sB')],[1,1]);assert.deepStrictEqual([A.get('kills'),A.get('sB')],[1,1])});
T('Sara شافت إن Host (زميلها) اتقتل وشالته',()=>{assert.strictEqual(B.get('AL.length'),0)});

// 6) انتحار (بدون قاتل) = نقطة للخصم
B.run('hp=0;lastBy=null');for(let i=0;i<3;i++)frame();
T('موت بدون قاتل = نقطة للفريق التاني',()=>{assert.deepStrictEqual([H.get('kills'),H.get('sB')],[1,2]);assert.deepStrictEqual([A.get('kills'),A.get('sB')],[2,1])});

// 7) انفجار: ظهر عند الباقي من غير ضرر
const n0=H.log.filter(l=>l=='boom-nl').length;B.run("boom(V(1,0,1),{splash:7,dmg:6,nm:'x'})");for(let i=0;i<3;i++)frame();
T('الانفجار اتبعت كمؤثر بس (nl) للباقي',()=>{assert.ok(H.log.filter(l=>l=='boom-nl').length>n0)});

// 8) فصل لاعب
H.run('NT.onDrop(1)');pump();
T('Ali اتشال من عند الباقي',()=>{assert.strictEqual(B.get('E.length'),0);assert.ok(B.log.some(l=>l.includes('Ali غادر')))});

// 9) نهاية: الوقت خلص عند المضيف
H.run('mt=0');for(let i=0;i<3;i++)frame();
T('الجولة خلصت عند الكل',()=>{assert.strictEqual(H.get('st'),'over');assert.strictEqual(B.get('st'),'over')});

// 10) رجوع للقائمة بيشيل الكل ويبلّغ الشبكة
B.run('NT.quit()');
T('الخروج بيرجّع للقائمة ويقفل الاتصال',()=>{assert.strictEqual(B.get('NT.on'),false);assert.strictEqual(B.get('st'),'menu');assert.strictEqual(B.get('WIN'),100);assert.ok(B.log.includes('leave'))});
console.log(ok+' passed');
