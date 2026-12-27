'use strict';
const $=s=>document.getElementById(s),page=$('page'),dlg=$('dialog'),S=D.S,pad=(x,d=2)=>String(x).padStart(d,'0'),serial=i=>'V'+pad(i,3),key='deg1-194-complete';
let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
let pitch=[0,75,100].includes(saved.pitch)?saved.pitch:0,done=new Set(saved.done||[]),fast=new Set(saved.fast||[]),step=0,bolt=0,part=0,see=false,explode=false,metal=false,full=false,phase=1,playing=0,enter=1,lastStep=0;
const seq=()=>S.map((_,i)=>i).filter(i=>!S[i].opt||pitch),order=S.flatMap(s=>s.bolts),pre=order.filter(i=>D.bb[i-1][24]),owner=i=>S.findIndex(s=>s.bolts.includes(i)),at=id=>D.geo.find(q=>q[0]==id)[1],row=i=>D.bb[i-1];
const panels=new Set(D.panels);
const panelCodes=new Set(D.panels.map(id=>D.parts[id][0]));
function shade(code){return panelCodes.has(code)?'グレー':'黒'}
function swatch(code){return '<i class="sample '+(panelCodes.has(code)?'panel':'frame')+'" aria-hidden="true"></i>'+shade(code)}
const dirs={'X+':'左 → 右','X-':'右 → 左','Y+':'正面 → 背面','Y-':'背面 → 正面','Z+':'下 → 上','Z-':'上 → 下'};
const svg={next:'M4 12H20 M13 5l7 7-7 7',back:'M20 12H4 M11 5l-7 7 7 7',steps:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',parts:'M12 2l10 5v10l-10 5-10-5V7ZM2 7l10 5 10-5M12 12v10',bolts:'M12 2l9 5v10l-9 5-9-5V7ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',play:'M6 4l13 8-13 8Z',see:'M2 12q10-15 20 0-10 15-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',explode:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5'};
function icon(k){return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${svg[k]}"/></svg>`}
for(const k of ['steps','parts','bolts','reset','see','explode'])$(k).insertAdjacentHTML('afterbegin',icon(k));
function save(){try{localStorage.setItem(key,JSON.stringify({pitch,printed:[...printed],done:[...done],fast:[...fast],last:step||lastStep}))}catch{}}
function options(){return `<h3>ミニPCの取り付け（任意）</h3><div class="options">${[0,75,100].map(t=>`<button class="${pitch===t?'on':''}" aria-pressed="${pitch===t}" onclick="option(${t})">${t?t+' mm角':'取り付けない'}</button>`).join('')}</div><p class="muted">ケース正面の穴間隔を選択。対応金具を確認できるまで「取り付けない」を選びます。</p>`}
function option(v){pitch=v;done.delete(22);done.delete(25);save();go(!v&&S[step].opt?21:step,0,false)}
const printed=new Set(saved.printed||[]);
const isFront=i=>i>=65&&i<=72;
let routeView=false;
const routes=[
 [[7,0,-9],[7,19,-28],[-30,30,-30]],
 [[4,0,10],[4,20,33],[-30,30,42]],
 [[6,0,-11],[6,23,-34],[-30,32,-40]],
 [[0,0,-15],[0,25,-35],[-71,30,-40],[-124,35,-43]]
];
function nutRoute(b,progress){
 const points=routes[Math.floor((b.i-65)/2)],pos=(1-progress)*points.length;
 const j=Math.min(Math.floor(pos),points.length-1);
 const p=new V(...(j?points[j-1]:[0,0,0])).lerp(new V(...points[j]),pos-j);
 p.x*=b.i%2?1:-1;
 return p.applyQuaternion(b.root.quaternion.clone().invert())
}
function toggleRoute(){
 routeView=!routeView;playing=0;phase=1;
 renderPage();resetView();
 if(routeView){phase=0;applyPose();if(!reduced.matches)playBolt()}
}
const qtyAt=(id,i)=>D.geo.filter(q=>q[0]===id&&q[1]===i).length;
function plateList(code,side=0){
 const end=code.endsWith('扉')?12:code.startsWith('10')?21:0;
 const nums=D.split.filter(([,cc,j])=>cc.includes(code)&&(!side||!end||(side===1?j<=end:j>end))).map(([,cc,j])=>j);
 return shade(code)+' P'+nums.map(x=>pad(x)).join(' / ');
}
function printCheck(i,b){
 b?printed.add(i):printed.delete(i);save();
 const top=dlg.scrollTop;menu('plates');dlg.scrollTop=top
}
function printMenu(){
 const tr=D.split.map(([g,cc,j],i)=>{
 const yes=printed.has(i),num='P'+pad(j);
 return `<tr class="${yes?'printed':''}"><td><label><input aria-label="${shade(cc[0])} ${num} 印刷済み" type="checkbox" ${yes?'checked':''} onchange="printCheck(${i},this.checked)"> ${num}</label></td><td>${swatch(cc[0])}</td><td>${[...new Set(cc)].map(c=>c+' ×'+cc.filter(x=>x===c).length).join('<br>')}</td><td>${g.toFixed(1)} g</td></tr>`
 }).join('');
 return `<h3>黒 25枚　グレー 20枚</h3>
 <p>色ごとにP01から数えます。黒P17がハンドル、黒P18〜25が側面枠です。黒P21とグレーP11を先に印刷すると、右後ろの上段枠で扉の爪を試せます。</p>
 <div class="tip">黒 約1,021 g ／ グレー 約556 g　約114時間17分<br>黒は1 kgを超えます。予備のフィラメントを用意してください。</div>
 <p>元データの読み込み時にブリム幅や初層速度が変わる場合があります。下表は外側ブリムを黒4 mm・グレー2 mm、初層を25 mm/s・初層インフィルを50 mm/sに設定して再計算した目安です。印刷前にスライサーで設定を確認してください。</p>
 <h3>印刷済み　${printed.size} / ${D.split.length} 枚</h3>
 <table class="prints"><tr><th>印刷済み</th><th>色</th><th>部品 × 数</th><th>試算</th></tr>${tr}</table>`
}

function menu(t){
 if(reading)go(step,0,false);
 const names={steps:'手順一覧',parts:'印刷部品',plates:'プレート一覧',bolts:'ボルト・ナット',info:'モデルと参照資料'};
 $('title').textContent=names[t];let s='';
 if(t!='steps')s=`<div class="tabs">${['parts','plates','bolts','info'].map((a,i)=>`<button class="${t==a?'on':''}" onclick="menu('${a}')">${['部品','印刷','金具','資料'][i]}</button>`).join('')}</div>`;
 if(t=='steps')s=`<p>確認済み ${seq().filter(i=>done.has(i)).length} / ${seq().length-1}　・　${pitch?'ミニPC '+pitch+' mm角':'ミニPCなし'}</p>`+seq().map((i,j)=>`<button class="entry ${i===step?'now':''}" onclick="go(${i})"><span>${j?pad(j):'TOP'}</span>${S[i].title}<small>${done.has(i)?'✓':S[i].group}</small></button>`).join('')+`<button class="outline" style="margin-top:14px" onclick="clearChecks()">工程と金具の履歴をリセット</button>`;
 if(t=='parts')s+='<p>マットブラック40点・マットグレー21点。部品を選ぶと単独表示します。プレート番号は色ごとにP01から始まります。</p>'+Object.keys(D.parts).sort((a,b)=>D.parts[a][0].localeCompare(D.parts[b][0])).map(id=>{const [code,n,pl,qty]=D.parts[id];return `<button class="entry" onclick="go(${at(id)},0,false);pick(${id})"><span>${code}</span>${n} ×${qty}<small>${swatch(code)}<br>${plateList(code)}</small></button>`}).join('');
 if(t=='plates')s+=printMenu();
 if(t=='bolts')s+=summary()+`<h3>位置から探す　確認済み ${fast.size} / 100</h3><input type="search" id="query" class="find" aria-label="ねじ番号・位置" placeholder="V044、取っ手、M4×25 など" oninput="search(this.value)"><div id="matches"></div>`;
 if(t=='info')s+=`${prototypeNote()}<h3>図の読み方</h3><p>フレームとハンドル07bはマットブラック、背面連結バー08c・各パネルはマットグレー。オレンジの輪郭が作業中の部品です。金色はボルト、水色は普通ナット、深緑はロックナット。金具の番号を選ぶと拡大し、動きと断面を確認できます。ドラッグで回転、ホイールやピンチで拡大、右ドラッグで移動。左右キーで手順を移動します。金具の再生は座面と挿入方向を示す模式図です。回転数と移動距離は実物とは異なります。</p><h3>寸法の前提</h3><p>ケース形状とボルト位置はv19.4 COMPLETEの組立形状と変更表、継続分の締結寸法を使用。公称寸法を使った機器、取付金具、ねじ山、移動経路は模式表示です。ミニPCは幅126 × 高さ126 × 奥行約44 mmの表示例です。実機の固定穴、端子、配線、荷重、工具や指の可動域は未検証。上が＋Z、右が＋X、背面が＋Y。組立座標の搭載面はZ18です。</p><h3>製品仕様・取付情報</h3><div class="refs">${D.sources.map(([t,u])=>`<a target="_blank" rel="noreferrer" href="${u}">${t} ↗</a>`).join('')}</div><p>説明書と実物の取付位置を優先してください。確認状況はこのブラウザに保存します。3D表示にはThree.js r160を使用。</p>`;
 $('contents').innerHTML=s;if(t=='bolts')search('');if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
function clearChecks(){if(confirm('工程と金具の確認履歴を消しますか？')){fast.clear();done.clear();save();renderPage();menu('steps')}}
function summary(){return '<table><tr><th>M4 首下</th><th>普通</th><th>ロック</th><th>本数</th></tr>'+[12,20,25,30,35,0].map(n=>{const a=D.bb.filter(w=>!n||+w[11]==n);return `<tr><td>${n?n+' mm':'合計'}</td><td>${a.filter(w=>w[9]=='普通').length}</td><td>${a.filter(w=>w[9]=='ロック').length}</td><td><b>${a.length}</b></td></tr>`}).join('')+'</table><p style="margin-top:10px">正面8本はすべて普通ナットです。V067・068はM4×35で集計しています。平座金 φ9 × 0.8 mm は2枚。ミニPC用つまみ4個・相手ねじ、機器の純正金具は別です。</p>'}
function search(s){
 let t=s.trim().toLowerCase().replace('x','×');if(/^\d{1,3}$/.test(t))t='v'+pad(t,3);
 $('matches').innerHTML=D.bb.map((r,j)=>[r,j+1]).filter(([r])=>[r[0],r[2],r[9],'M4×'+r[11],S[owner(+r[0].slice(1))].title].join(' ').toLowerCase().includes(t)).map(([r,i])=>`<button class="entry" onclick="go(${owner(i)},${i})"><span>${r[0]}</span>${r[2]}<small>${fast.has(i)?'✓ ':''}M4×${r[11]}　${r[9]}</small></button>`).join('')||'<p>該当するねじがありません。</p>'
}
function sets(nums,p=false){
 const groups={};for(let i of nums){let r=row(i),k=(p?'':('M4×'+r[11]+'　'))+r[9]+'ナット'+(+r[8]?' ＋ 座金':'');(groups[k]??=[]).push(i)}
 return Object.entries(groups).map(([k,list])=>`<div class="set"><div class="row"><span><i class="${k.includes('ロック')?'lock':''}"></i>${k}</span><span>× ${list.length}</span></div><div class="chips">${list.map(i=>`<button class="bolt ${fast.has(i)?'done':''}" onclick="go(step,${i})">${serial(i)}${fast.has(i)?' ✓':''}</button>`).join('')}</div></div>`).join('')
}
function mark(isBolt,b){const a=isBolt?fast:done,k=isBolt?bolt:step;b?a.add(k):a.delete(k);save()}
function go(i,b=0,animate=true,fromStory=false){
 if(reading&&!fromStory)stopStory();
 if(dlg.open)dlg.close();anim=0;routeView=false;step=i;bolt=b;part=0;see=i==20||!!b;metal=!!b||S[i].pre||false;explode=false;full=false;phase=1;playing=0;enter=1;
 if(i)lastStep=i;save();renderPage();resetView();if(!b&&animate&&i>1&&i<S.length-1&&!reduced.matches)replay()
}
function move(d){if(reading){storyMove(d);return}const list=bolt?(S[step].pre?pre:S[step].bolts):seq(),j=list.indexOf(bolt||step)+d;if(j<0||j>=list.length){if(bolt)go(step,0,false);return}bolt?go(step,list[j]):go(list[j])}
function check(b){return `<label class="check"><input type="checkbox" onchange="mark(${b},this.checked)" ${(b?fast:done).has(b?bolt:step)?'checked':''}>${b?'この締結を確認した':'この手順を確認した'}</label>`}
function prototypeNote(){
 return '<section class="prototype-note"><strong>試作中　v19.4 COMPLETE</strong><p>設計位置での干渉と全45枚のスライスを確認しました。実機の組み立て、扉の弾性、配線、排熱、ハンドルの耐荷重は未検証です。移動時は底面を支えてください。</p></section>'
}
function renderPage(){
 const s=S[step],a=seq(),ix=a.indexOf(step),count=a.length-1,preload=s.pre;
 let c='',nav='';page.className=step?'':'cover';$('track').innerHTML=`<i style="width:${ix/count*100}%"></i>`;
 if(!step){
 c=`<div><div class="kicker">3D 組立ガイド</div><h1>DEG1<span>Mini MeshFrame</span></h1><p>電源とGPUをDEG1に載せ、ケースに収めます。正面にはミニPCを追加できます。正面8本は普通ナットを側面から押さえて締め、最後に扉8枚を付けます。</p><button class="outline door-link" onclick="go(26)">メッシュ扉の着脱を見る ${icon('next')}</button>${prototypeNote()}<div class="colorkey"><span><i class="sample frame"></i>フレーム・ハンドル</span><span><i class="sample panel"></i>パネル・扉・背面連結バー</span></div><div class="stats"><div><b>61<small>点</small></b>印刷部品</div><div><b>100<small>本</small></b>M4ボルト</div><div><b>${count}<small>工程</small></b>組み立て</div></div>${options()}<h3>搭載を想定した機器</h3><p>MINISFORUM DEG1<br>玄人志向 KRPW-GS850W/90+<br>MSI GeForce RTX 5060 Ti 16G VENTUS 2X OC PLUS</p></div>`;
 nav=(a.includes(lastStep)&&lastStep>1?`<button onclick="go(${lastStep})">続きから</button>`:'')+`<button class="primary wide" style="flex:1" onclick="startStory(1)">スクロールで組み立てる ${icon('next')}</button>`
 }else if(bolt){
 const r=row(bolt),ids=preload?pre:s.bolts,j=ids.indexOf(bolt);
 c=`<button class="outline" onclick="go(step,0,false)">${icon('back')} 工程に戻る</button><h2 style="margin-top:14px">${r[0]}　${r[2]}</h2><div class="kicker">${preload?'ナット先入れ ／ 後で使うボルト':'M4×'+r[11]+' mm'}　・　${r[9]}ナット${+r[8]?' ＋ 平座金':''}</div>
 ${isFront(bolt)?`<div class="route-control"><button class="outline" aria-pressed="${routeView}" onclick="toggleRoute()">${icon(routeView?'back':'play')}${routeView?'締結位置を拡大':'側面からナットを入れる経路を見る'}</button><small>${bolt%2?'左':'右'}前${bolt<69?'下':'上'}の開口から挿入。工具と配線は省略した模式図です。</small></div>`:''}
 ${preload?'<p>3Dは先入れする金具を表示します。断面は後でボルトを締めた状態です。</p>':''}<div class="cut"><div class="row"><strong>頭側</strong><span>挿入方向　${dirs[r[3]]}</span><strong>ナット側</strong></div><div id="drawing"></div><div class="line"><button id="play" onclick="playBolt()">再生</button><input id="scrub" aria-label="ねじの挿入" type="range" min="0" max="100" value="100" oninput="playing=0;phase=this.value/100;applyPose()"><small id="stage"></small></div></div>
 <div class="data"><span>首下長 / 挟み厚</span><b>${r[11]} / ${+r[7]} mm</b><span>ナット高さ / 先端余り</span><b>${+r[10]} / ${+r[12]} mm</b>${r[24]?`<span>ナット挿入</span><b>${r[24]}</b>`:''}${r[25]?`<span>穴底まで</span><b>${r[25]} mm</b>`:''}<span>頭座 XYZ</span><b>${r.slice(4,7).map(Number).join(' / ')}</b></div>
 <p>${r[16]}</p>${r[30]?`<div class="tip">${r[30]}</div>`:''}<div style="margin-top:16px">${preload?`<button class="outline" onclick="go(${owner(bolt)},bolt)">このボルトの締結工程へ</button>`:check(true)}</div>`;
 nav=`<button onclick="move(-1)" ${!j?'disabled':''}>${icon('back')} 前</button><button onclick="go(step,0,false)" class="jumper">${j+1} / ${ids.length} 本</button><button class="primary" onclick="move(1)">${j==ids.length-1?'工程に戻る':'次のねじ'} ${icon('next')}</button>`
 }else{
 const ids=step==22?S[21].ids:s.ids;
 c=`<div class="kicker">STEP ${pad(ix)}　 /　 ${s.group}</div><h2>${s.title}</h2>${s.options?options():''}${step==22?`<h3>${pitch} mm角　・　Z${120-pitch/2} / ${120+pitch/2} mm</h3><div class="cut"><div class="row"><b>外側</b>ねじ → 金具 → 正面板 → つまみ<b>内側</b></div><button class="outline" onclick="mode(&quot;explode&quot;)">金具を分解・復元</button></div>`:''}
 ${s.door?`<div class="cut travel"><div class="row"><strong>取り外し</strong><small id="doorState">固定位置</small><strong>取り付け</strong></div><input id="doorTravel" aria-label="扉の着脱位置" type="range" min="0" max="100" value="100" oninput="anim=0;enter=this.value/100;part=0;explode=false;updateScene()"></div>`:''}
 ${step===20?'<div class="cut"><div class="row"><strong>正面の外</strong><small id="travel">搭載位置</small><strong>ケース内</strong></div><input type="range" style="width:100%;margin:12px 0 0" aria-label="機器の挿入位置" id="slide" min="0" max="100" value="100" oninput="anim=0;enter=this.value/100;explode=false;part=0;updateScene()"></div>':''}
 <ol>${s.do.map(t=>`<li>${t}</li>`).join('')}</ol><div class="tip">${s.tip}</div>${step==1?'<button class="outline" onclick="menu(\'plates\')">印刷リストを確認</button>'+summary():''}
 ${ids.length?'<h3>印刷部品　<small>選択して単独表示</small></h3><div class="chips">'+ids.map(id=>{let [code,n,pl,qty]=D.parts[id];return `<button data-part="${id}" onclick="pick(${id})"><div><i class="sample ${panels.has(id)?"panel":"frame"}"></i><b>${code}</b> ${n} ×${s.side?qtyAt(id,step):qty}<br><small>${plateList(code,s.side)}</small></div></button>`}).join('')+'</div>':''}
 ${(preload||s.bolts.length)?`<h3>${preload?'先入れするナット':'ボルト・ナット'}　<small>番号を選んで拡大・再生</small></h3>${sets(preload?pre:s.bolts,preload)}`:''}
 ${step===S.length-1?`<p>ねじの確認記録　${fast.size} / 100 本</p><button class="outline" onclick="menu('bolts')">ねじ一覧を開く</button>`:''}
 <div style="margin-top:21px">${check(false)}</div>`;
 nav=`<button onclick="move(-1)">${icon('back')} 戻る</button><button class="jumper" onclick="menu('steps')">${pad(ix)} / ${count} ${icon('steps')}</button><button class="primary" onclick="${step===S.length-1?'go(0)':'move(1)'}">${step===S.length-1?'表紙へ':'次の手順'} ${icon('next')}</button>`
 }
 page.innerHTML=c;page.scrollTop=0;$('foot').innerHTML=nav
}


const T=THREE,V=T.Vector3,rad=Math.PI/180,canvas=$('model'),scene=new T.Scene(),cam=new T.OrthographicCamera(-200,200,200,-200,1,5000),reduced=matchMedia('(prefers-reduced-motion:reduce)');
const prints=[],hardware=[],units=[],marks=[],center=new V(),pan=new V(),aim=new V(),cache={},palette={dark:0x1e1e20,light:0x8e9297,orange:0xff741e,blue:0x3c95db,lock:0x008e8a,bolt:0xffb124};
let renderer,shadow,az=0,el=0,zoom=1,w=0,h=0,span=400,frame=0,anim=0,knobs,board,kpc,activeBounds,ghostParts;
function mat(c,metalness=.14){let k=c+'-'+metalness;return cache[k]??=new T.MeshStandardMaterial({color:c,metalness,roughness:.56,flatShading:true})}
function mesh(group,geo,color,x,y,z){const o=new T.Mesh(geo,typeof color=='number'?mat(color):color);o.position.set(x,y,z);group.add(o);return o}
function box(g,dim,pos,c){return mesh(g,new T.BoxGeometry(...dim),c,...pos)}
function cylinder(g,r,height,pos,c,ax=2,sides=36){
 const m=mesh(g,new T.CylinderGeometry(r,r,height,sides),c,...pos);if(ax==0)m.rotation.z=-Math.PI/2;else if(ax==2)m.rotation.x=Math.PI/2;return m
}
function ring(g,r,inner,len,z,c,N=6,turn=0,hex=false){
 let shape=new T.Shape(),hole=new T.Path();
 for(let i=0;i<=N;i++){let a=turn+2*Math.PI*i/N;shape[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
 if(hex){for(let i=0;i<=6;i++)hole[i?'lineTo':'moveTo'](inner*Math.cos(-i*Math.PI/3),inner*Math.sin(-i*Math.PI/3))}
 else hole.absarc(0,0,inner,0,2*Math.PI,true);
 shape.holes.push(hole);return mesh(g,new T.ExtrudeGeometry(shape,{depth:len,bevelEnabled:false,curveSegments:10}),c,0,0,z)
}
function fan(g,x,y,z,r,sign){
 const disk=new T.Group();disk.position.set(x,y,z);disk.rotation.y=sign*Math.PI/2;g.add(disk);
 cylinder(disk,r,1,[0,0,0],0x111d27);cylinder(disk,.24*r,2,[0,0,1],0x536d79);
 for(let j=0;j<11;j++){let group=new T.Group();disk.add(group);group.rotation.z=j*2*Math.PI/11;const blade=box(group,[r*.64,r*.18,1],[r*.57,0,.9],0x344654);blade.rotation.z=.37}
 ring(disk,r,.94*r,1,1,0x607480,48)
}
function device(id){
 const g=new T.Group(),dark=0x1c2a35,trim=0x536675,ice=0xa4b6bd;
 if(id===1){
  box(g,[175,270,33],[0,0,36.5],dark);box(g,[174,269,4],[0,0,55],trim);
  box(g,[164,260,2],[0,0,58],0x364a54);
  for(let x of [-75,75])for(let y of [-122,122])cylinder(g,6,2,[x,y,19],dark);
  for(let i=0;i<21;i++)box(g,[1,4,13],[-87.4,58-i*6,36],0x71828b);
  box(g,[9,135,3],[-31,42,59],dark);box(g,[4,122,1],[-31,42,60.5],0xb19050);
  box(g,[50,12,3],[28,-45,59],dark);for(let j=0;j<12;j++)box(g,[2.4,8,1],[6+j*4,-45,60.8],trim)
 }else if(id===2){
  box(g,[84,140,150],[38,65,134],dark);box(g,[86,131,3],[38,64,206.8],trim);fan(g,79,65,134,60,1);
  for(let i=-10;i<=10;i++){let k=6*i;box(g,[1.4,Math.sqrt(3600-k*k)*2,1.5],[81,65,134+k],0x697985)}
  for(let i=0;i<11;i++)box(g,[61,1,2.5],[38,135,186-i*7],trim);
  box(g,[30,2,21],[23,135,88],0x060d12);box(g,[14,2,19],[59,135,88],0x82969e);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(g,[24,2,13],[22+j*31,-5,92+i*25],trim);
  box(g,[78,3,8],[38,2,202],0xd37f30)
 }else if(id===3){
  box(g,[36,227,125],[-43.5,21.5,122.5],0x263940);box(g,[2,225,121],[-25,21,122],trim);
  box(g,[5,223,113],[-61,21,123],ice);
  fan(g,-63,-33,123,50,-1);fan(g,-63,76,123,50,-1);
  for(let j=0;j<42;j++)box(g,[24,1.9,4],[-44,-75+4.7*j,184],0x84969c)
  box(g,[2,143,9],[-63.5,10,180],0x27867a);box(g,[39,2,121],[-44,134,123],ice);
  for(let j=0;j<4;j++)box(g,[14,1.6,9],[-44,135,84+20*j],dark);
  box(g,[17,25,5],[-42,-41,184],dark)
 }
 scene.add(g);return g
}
function extras(){
 board=new T.Group();scene.add(board);kpc=new T.Group();scene.add(kpc);
 const shell=0x26343c,face=0x43525c,al=0x899aa0,port=0x08171e;
 function rounded(w,h,d,y,r,col){
  const p=new T.Shape(),a=w/2,b=h/2;
  p.moveTo(-a+r,-b);p.lineTo(a-r,-b);p.quadraticCurveTo(a,-b,a,-b+r);p.lineTo(a,b-r);p.quadraticCurveTo(a,b,a-r,b);p.lineTo(-a+r,b);p.quadraticCurveTo(-a,b,-a,b-r);p.lineTo(-a,-b+r);p.quadraticCurveTo(-a,-b,-a+r,-b);
  const o=mesh(kpc,new T.ExtrudeGeometry(p,{depth:d,bevelEnabled:false}),col,0,y,120);o.rotation.x=Math.PI/2;
 }
 rounded(122,122,4,-154,7,port);rounded(126,126,35,-158,8,face);
 rounded(126,126,1,-193,8,al);rounded(125,125,3,-194,8,shell);
 rounded(118,118,.4,-197,7,face);
 for(let i=-11;i<=11;i++){
  const h=2*Math.sqrt(47**2-(4*i)**2);
  box(kpc,[2.2,.5,h],[4*i,-197.4,120],port)
 }
 for(const x of [-63,63])for(let j=0;j<25;j++)box(kpc,[.5,20,2.1],[x,-175,72+j*4],port);
 const io=(x,sx,sz,col)=>box(kpc,[sx,sz,.6],[x,-175.5,183.2],col);
 for(let x of [-39,-19]){
  io(x,16,8,al);io(x,14,6,port);box(kpc,[12,2,.7],[x,-177,183.75],0x3296da)
 }
 io(1,10,4,port);cylinder(kpc,3,.9,[18,-175.5,183.4],port);
 cylinder(kpc,7,1,[40,-175.5,183.4],0x90ded6);cylinder(kpc,5.7,1,[40,-175.5,184],shell);
 for(let x of [-41,-18,7,32])box(kpc,[16,10,1],[x,-175,57],port);
}
function bracket(){
 if(!board||board.userData.pitch==pitch)return;
 board.traverse(o=>o.geometry?.dispose());board.clear();board.userData.pitch=pitch;
 if(!pitch)return;const p=pitch/2;
 for(let i of [-1,1]){
  box(board,[pitch+12,3,13],[0,-149.5,p*i+120],0x397579);
  box(board,[12,3,pitch-13],[p*i,-149.5,120],0x397579);
  for(let j of [-1,1]){
   let x=p*i,z=120+p*j;
   const boltPair=new T.Group(),dial=new T.Group();
   boltPair.name='screw';dial.name='dial';board.add(boltPair,dial);
   cylinder(boltPair,3.5,3,[x,-152.5,z],palette.bolt,1);cylinder(boltPair,2,13,[x,-144.5,z],palette.bolt,1);
   dial.position.set(x,0,z);cylinder(dial,7,4,[0,-140,0],0x233038,1,36);
   for(let t=0;t<20;t++){const a=t*Math.PI/10;box(dial,[.6,3.6,.7],[6.86*Math.cos(a),-140,6.86*Math.sin(a)],0x59656b).rotation.y=-a}
   cylinder(dial,4.6,1,[0,-142.5,0],0x829399,1);cylinder(dial,2.1,.2,[0,-138,0],0xaabec3,1)
  }
 }
}
function mountPose(f){
 const showing=step===22&&!part;
 board.position.y=step===23?-70*f:showing?-(explode?104:34)*f:0;
 for(const obj of board.children){
  if(!obj.name)continue;
  obj.position.y=(showing&&obj.name==='dial')?(explode?195:65)*f:showing&&obj.name==='screw'?-(explode?83:34)*f:0;
  if(obj.name==='dial')obj.rotation.y=showing?-5*Math.PI*f:0
 }
 kpc.position.y=step===25?-75*f:0;
}

function screw(i,r){
 const root=new T.Group(),b=new T.Group(),nut=new T.Group(),ws=new T.Group(),a='XYZ'.indexOf(r[3][0]),sg=r[3][1]=='+'?1:-1,axis=new V().setComponent(a,sg);
 root.position.fromArray(r.slice(4,7).map(Number));
 const X=a==0?new V(0,0,-1):new V(1,0,0),Y=new V().crossVectors(axis,X);root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,axis));
 root.add(b,nut,ws);scene.add(root);
 const L=+r[11],G=+r[7],H=+r[10],lock=H===5,turn=(a===0||[19,20,21,22,31,32,33,34,51,52,53,54,55,56].includes(i))?Math.PI/2:0;
 const brass=mat(palette.bolt,.28);
 cylinder(b,2,L,[0,0,L/2],brass,2,16);ring(b,3.5,1.73,4,-4,brass,24,0,true);cylinder(b,1.75,.2,[0,0,-2.4],0x573e23,2,6);
 ring(nut,7/Math.sqrt(3),2.01,lock?3.6:H,0,lock?palette.lock:palette.blue,6,turn);
 if(lock){ring(nut,3.42,2.01,1.4,3.6,0x005c5d,24);ring(nut,2.86,2.02,.14,4.87,0xc5ebdd,24)}
 if(+r[8])ring(ws,4.5,2.2,.8,G-.8,0xb5c5d0,32);
 nut.position.z=G;
 const path=new V();if(r[24])path.copy(new V(...({'左':[-1,0,0],'右':[1,0,0],'正':[0,-1,0],'背':[0,1,0]})[r[24][0]]));
 else if([59,60].includes(i))path.z=1;
 else if([61,62].includes(i))path.z=-1;
 else path.copy(axis);
 path.applyQuaternion(root.quaternion.clone().invert());
 return {root,b,nut,ws,path,axis,L,G,H,i,at:owner(i),home:root.position.clone(),early:!!r[24]}
}
function init(){
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));cam.up.set(0,0,1);
 scene.add(new T.HemisphereLight(0xf6fbff,0xd5e3ff,1.7));
 for(let [x,y,z,c,k] of [[-4,-5,7,0xfff8e9,2.3],[3,4,5,0xffffff,1.7],[3,-2,-4,0xc6e5ff,.92]]){let l=new T.DirectionalLight(c,k);l.position.set(x,y,z);scene.add(l)}
 function read(s,A){return new A(Uint8Array.from(atob(s),c=>c.charCodeAt()).buffer)}
 for(const [id,at,pos,fac] of D.geo){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(read(pos,Int16Array),x=>x*.01),3));g.setIndex(new T.BufferAttribute(read(fac,Uint16Array),1));g.computeBoundingBox();let c=g.boundingBox.getCenter(new V()),x=Math.sign(c.x),y=Math.sign(c.y);
  const color=panels.has(id)?palette.light:palette.dark;
  let m=new T.MeshStandardMaterial({color,flatShading:true,roughness:.75,metalness:.12,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  let obj=new T.Mesh(g,m);obj.userData.part=id;scene.add(obj);
  obj.add(new T.LineSegments(new T.EdgesGeometry(g,37),new T.LineBasicMaterial({color:0x152b3b,transparent:true,opacity:.17})));
  let off=({1:[0,0,-55],2:[x*25,y*38,-36],22:[0,0,-16],19:[x*36,y*13,0],3:[x*27,y*26,0],4:[x*35,0,0],5:[0,y*50,48],6:[x*50,y*26,40],23:[0,y*28,71],7:[0,0,80],8:[0,0,148],15:[x*42,y*43,104],21:[x*42,y*43,104],17:[0,119,0],10:[-16,163,0],12:[0,-166,17],14:[x*119,y*33,-18],28:[x*119,y*33,22],13:[x*163,0,10]})[id]||[x*37,y*95,c.z<118?-32:23];
  if(id>=31&&id<=34)off=[x*68,y*12,0];
  prints.push({id,at,obj,c,color,delta:new V(...off)})
 }
 D.bb.forEach((r,j)=>hardware.push(screw(j+1,r)));
 for(let i=1;i<=3;i++)units.push(device(i));extras();
 let paper=document.createElement('canvas');paper.width=paper.height=256;let ctx=paper.getContext('2d'),gr=ctx.createRadialGradient(128,128,1,128,128,128);gr.addColorStop(0,'#1a394f47');gr.addColorStop(.6,'#2343571f');gr.addColorStop(1,'#23435700');ctx.fillStyle=gr;ctx.fillRect(0,0,256,256);
 shadow=mesh(scene,new T.PlaneGeometry(385,467),new T.MeshBasicMaterial({map:new T.CanvasTexture(paper),transparent:true,depthWrite:false}),0,0,-2);
}


function updateScene(){
 const s=S[step],all=step<2||step===S.length-1,desk=step>=17&&step<=19,front=step===21||step===22;
 $('focus').hidden=!(part||bolt);$('focus').innerHTML=part?`<button onclick="pick(0)">${D.parts[part][0]}　${D.parts[part][1]}（${shade(D.parts[part][0])}）　${plateList(D.parts[part][0],S[step].side)}　✕</button>`:bolt?`<button onclick="go(step,0,false)">${serial(bolt)}　${dirs[row(bolt)[3]]}　✕</button>`:'';
 for(const [id,on] of [['see',see],['explode',explode],['metal',metal]]){$(id).classList.toggle('on',!!on);$(id).setAttribute('aria-pressed',!!on)}
 $('see').disabled=!!part||desk;$('explode').disabled=!!bolt||!!part;$('metal').disabled=desk||!!part||front||!!bolt;
 $('replay').innerHTML=icon('play')+(part?'全体へ':bolt?'再生':all?'組立順':step==20?'挿入を再生':'再生');
 $('legend').textContent=part?'部品単独':bolt?'金：ボルト　青緑系：ナット':explode?'分解表示':desk||step==20?'機器は仮外形':step==22||step==25?'ミニPC・金具は取付例':see?'透視表示':step==0?'ドラッグで回転':'オレンジの輪郭＝作業部品';
 document.querySelectorAll('[data-part]').forEach(b=>b.classList.toggle('on',+b.dataset.part==part));
 if(!renderer){if(bolt)drawCut();return}
 bracket();const bounds=new T.Box3();
 for(let o of prints){
  let {obj,id,c,at}=o,m=obj.material;
  const now=at===step||step==12&&at==11||step==23&&at==21||step==5&&at==4;
  obj.rotation.y=0;
  obj.visible=part?id===part&&(!s.side||at===step):all||(!desk&&(s.only?(front?at==21:at==step):at<=step));
  if(!obj.visible)continue;
  const pane=panels.has(id);
  const hidden=see&&!part&&(!!bolt||metal||pane||id==12||id==10||id==13||s.pre||step==20);
  if(m.transparent!==!!hidden){m.transparent=!!hidden;m.needsUpdate=true}m.depthWrite=!hidden;m.opacity=hidden?(bolt ? .12 : metal ? .19 : step==20 ? (pane ? .09 : .43) : .085):1;
  m.color.setHex(o.color);
  const accent=now&&!all&&!part&&!bolt;
  const edges=obj.children[0].material;
  edges.color.setHex(accent?palette.orange:pane?0x242526:0x9c9d9e);
  edges.opacity=accent?(pane?.49:.74):(pane?.21:.18);
  obj.children[0].visible=!hidden;obj.position.copy(o.delta).multiplyScalar(explode&&step!==22?1:0);
  bounds.expandByObject(obj)
 }
 for(let b of hardware){
  const {i,root}=b,early=b.early&&step>=4&&b.at>step&&!all;
  const current=s.bolts.includes(i)||!!s.pre&&b.early;
  root.visible=!!(!part&&!desk&&!front&&(bolt?bolt==i:s.only?current:all||b.at<=step||early));
  b.b.visible=b.ws.visible=!early||!!bolt&&!s.pre;b.nut.visible=true;
  if(bolt&&s.pre)b.b.visible=b.ws.visible=false;
  root.position.copy(b.home);b.ws.position.set(0,0,0);b.nut.position.set(0,0,b.G);b.b.position.z=0;b.b.rotation.z=0;
  if(explode){root.visible=root.visible&&(current||metal);root.position.addScaledVector(b.axis,-40);b.nut.position.z+=75}
  if(!root.visible)continue;
  if(!bolt&&see&&!current&&(!all||!metal))root.visible=false;
  if(root.visible)bounds.expandByObject(root);
 }
 units.forEach((o,i)=>{
  o.visible=!part&&(all||step>=20&&!s.only||desk&&step>=17+i);
  o.position.set(0,0,0);if(explode)o.position.set(i==2?-70:i==1?65:0,0,i==0?0:48);
  if(o.visible)bounds.expandByObject(o)
 });
 board.visible=!!pitch&&!part&&(all||step>=22);kpc.visible=!!pitch&&!part&&(all||step>=25);
 if(see&&all){kpc.visible=false;board.visible=false}
 mountPose(0);
 if(explode){if(step===22)mountPose(1);else{board.position.y=-107;kpc.position.y=-175}}
 if(board.visible)bounds.expandByObject(board);if(kpc.visible)bounds.expandByObject(kpc);
 shadow.visible=!part&&!s.only&&!bolt&&!explode&&el>=0&&!desk&&step!==20;
 if(bounds.isEmpty())bounds.set(new V(-90,-90,-90),new V(90,90,90));
 if(s.door&&!part&&!explode)bounds.expandByPoint(new V(s.side*164,0,180));
 if(step==20&&!bolt&&!part&&!explode&&enter<1){bounds.expandByPoint(new V(-88,-435,18));bounds.expandByPoint(new V(88,-435,209))}
 if(bolt){
  const b=hardware[bolt-1];center.copy(b.home).addScaledVector(b.axis,b.G/2);span=Math.max(65,b.L*2.45);
  if(routeView){
   const side=bolt%2?-1:1;
   center.set(side*(bolt>70?68:99),-119,b.home.z+(bolt<67?-15:bolt<69?18:-20));
   span=bolt>70?184:136
  }
 }else{
  bounds.getCenter(center);const size=bounds.getSize(new V());span=Math.max(60,size.length()*.92);
  if(step==20)span=size.length()*.92;if(step===25&&!explode)span*=1.15;
 }
 activeBounds=bounds;
 makePins();applyPose()
}
function makePins(){
 $('pins').innerHTML='';marks.length=0;
 if(part||bolt||explode||!metal||!renderer)return;
 const ids=S[step].pre?pre:S[step].bolts;
 for(let i of ids){let el=document.createElement('button');el.textContent=serial(i);el.onclick=()=>go(step,i);$('pins').append(el);marks.push([el,hardware[i-1]])}
}
function placePins(){
 if(!marks.length)return;
 const host=$('pins'),ns='http://www.w3.org/2000/svg';
 let wires=host.querySelector('svg');
 if(!wires){wires=document.createElementNS(ns,'svg');wires.style.cssText='width:100%;height:100%;position:absolute;inset:0;overflow:hidden';host.prepend(wires)}
 let dots=[],lines='',ends='';
 const dir=cam.position.clone().sub(aim).normalize();
 for(const [label,b] of marks){
  const onNut=S[step].pre||dir.dot(b.axis)>0;
  const p=b.root.position.clone().addScaledVector(b.axis,onNut?b.G+b.H/2:-3.5).project(cam);
  const x=(p.x+1)*w/2,y=(1-p.y)*h/2;
  label.hidden=x<0||y<0||x>w||y>h;
  if(!label.hidden)dots.push({label,x,y})
 }
 dots.sort((a,b)=>a.x-b.x);
 const mobile=h<420||w<520,top=mobile?55:82,btm=h-(mobile?54:78);
 let split=dots.filter(d=>d.x<w/2).length;
 if(Math.min(split,dots.length-split)<dots.length*.32)split=Math.ceil(dots.length/2);
 for(let side of [-1,1]){
  const group=(side<0?dots.slice(0,split):dots.slice(split)).sort((a,b)=>a.y-b.y||side*(b.x-a.x));
  if(!group.length)continue;
  const gap=Math.min(mobile?21:32,(btm-top)/Math.max(1,group.length-1));
  const edge=side<0?Math.min(...group.map(d=>d.x)):Math.max(...group.map(d=>d.x));
  const col=Math.min(w-34,Math.max(34,edge+side*(mobile?40:76)));
  let last=top-gap;
  group.forEach(({label,x,y},i)=>{
   const ly=Math.min(btm-gap*(group.length-1-i),Math.max(last+gap,y));last=ly;
   label.style.left=col+'px';label.style.top=ly+'px';
   label.style.fontSize=gap<18?'9px':'';label.style.padding=gap<18?'0px 3px':'';
   const path='M'+col+' '+ly+'L'+x+' '+y;
   lines+='<path d="'+path+'" stroke="white" stroke-width="3"/><path d="'+path+'" stroke="#315266" stroke-width="1.25"/>';
   ends+='<circle cx="'+x+'" cy="'+y+'" r="'+(mobile?2.8:4)+'" fill="#ffc344" stroke="#153348" stroke-width="1.3"/>'
  })
 }
 wires.innerHTML=lines+ends
}
const views={front:[0,0],back:[180,0],right:[90,0],left:[-90,0],top:[0,89.95],bottom:[0,-89.95]};
function resetView(preset='auto'){
 $('view').value=preset;[az,el]=views[preset]||(bolt?({'Z-':[29,27],'Z+':[29,-27],'Y+':[52,19],'Y-':[132,19],'X+':[-32,19],'X-':[32,19]})[row(bolt)[3]]:S[step].view);
 if(routeView&&preset==='auto'){az=(bolt%2?-1:1)*48;el=(bolt===67||bolt===68)?22:-14}
 zoom=1;pan.set(0,0,0);updateScene()
}
$('view').onchange=e=>resetView(e.target.value);
function mode(m){
 if(m=='see')see=!see;
 if(m=='explode'){explode=!explode;see=false;metal=false}
 if(m=='metal'){metal=!metal;see=metal;explode=false}
 enter=1;anim=0;updateScene()
}
function pick(i){if(reading)go(step,0,false);part=i==part?0:i;see=explode=metal=false;anim=0;enter=1;resetView()}
function mag(f){zoom=Math.min(9,Math.max(.35,zoom*f));request()}
function request(){if(!frame)frame=requestAnimationFrame(draw)}
function draw(){
 frame=0;if(!renderer)return;
 const W=canvas.clientWidth,H=canvas.clientHeight;if(!W||!H)return;
 if(w!==W||h!==H){w=W;h=H;renderer.setSize(w,h,false)}
 const rx=az*rad,rz=el*rad;
 const dir=new V(Math.sin(rx)*Math.cos(rz),-Math.cos(rx)*Math.cos(rz),Math.sin(rz)),up=new V(0,0,1),right=dir.clone().cross(up).normalize().negate(),vert=dir.clone().cross(right);
 let fit=span;
 if(!bolt&&activeBounds){
  const sz=activeBounds.getSize(new V());
  const width=Math.abs(right.x)*sz.x+Math.abs(right.y)*sz.y,height=Math.abs(vert.x)*sz.x+Math.abs(vert.y)*sz.y+Math.abs(vert.z)*sz.z;
  fit=Math.max(width*h/(w*.87),height*h/Math.max(h-((w<530||h<450)?92:161),h*.55),55)*1.05
 }else fit=span*Math.max(1,h/w,h/Math.max(h-130,h*.55));
 fit/=zoom;
 cam.left=-fit*w/h/2;cam.right=-cam.left;cam.top=fit/2;cam.bottom=-cam.top;cam.updateProjectionMatrix();
 aim.copy(center).add(pan);cam.position.copy(aim).addScaledVector(dir,1650);cam.lookAt(aim);cam.updateMatrixWorld();
 if(shadow)shadow.visible=shadow.visible&&el>0;
 renderer.render(scene,cam);placePins()
}
function drawCut(){
 if(!$('drawing'))return;
 const r=row(bolt),L=+r[11],G=+r[7],H=+r[10],A=+r[8]*.8,F=323/(L+10),X=13+F*10,head=X-F*6*(1-(S[step].pre?1:phase)),end=head+L*F,nut=X+G*F,c=H==5?'#007971':'#397fc0';
 $('drawing').innerHTML=`<svg viewBox="0 0 370 110"><path fill="#bed0d8" d="M${X} 12h${(G-A)*F}v24H${X}zM${X} 63h${(G-A)*F}v24H${X}z"/><rect x="${head}" y="42" width="${F*L}" height="15" rx="2" fill="#be7315"/><rect x="${head-4*F}" y="24" width="${4*F}" height="51" fill="#e79a28" rx="3"/><path fill="#b4bfc5" d="M${nut-A*F} 20h${A*F}v60h${-A*F}Z"/><path fill="${c}" d="M${nut} 21h${F*H}v20h${-F*H}ZM${nut} 58h${F*H}v20h${-F*H}Z"/><text x="${X+(G-A)*F/2}" y="29" font-size="13" fill="#223d50" text-anchor="middle">${G} mm</text><text x="355" y="104" text-anchor="end" font-size="13" fill="#354c5e">締結後 ＋${r[12]} mm</text></svg>`;
 $('scrub').value=phase*100;$('play').textContent=playing?'停止':'再生';$('stage').textContent=S[step].pre?(phase>=1?'先入れ完了':'ナット挿入'):(phase>=1?'締結位置':isFront(bolt)&&phase<.56?'ナットを配置':phase<.3?'準備':'挿入中')
}
function applyPose(){
 if($('slide')){$('slide').value=enter*100;$('travel').textContent=enter==1?'搭載位置':'あと '+Math.round(300*(1-enter))+' mm（模式図）'}
 if($('doorTravel')){$('doorTravel').value=enter*100;$('doorState').textContent=enter===1?'固定位置':enter<.18?'枠の外':enter<.33?'下フック':'上爪を解除'}
 if(bolt)drawCut();if(!renderer)return;
 if(bolt){
  let b=hardware[bolt-1];const preOnly=S[step].pre;
  const n=preOnly?phase:b.early?1:Math.min(1,phase*3.6);
  b.nut.position.set(0,0,b.G).addScaledVector(b.path,(1-n)*(b.early?15:11));
  let f=b.early?phase:Math.max(0,(phase-.28)/.72);
  if(isFront(b.i)){
   const travel=Math.min(1,phase/.56),offset=nutRoute(b,travel);
   b.nut.position.set(0,0,b.G).add(offset);
   b.ws.position.copy(offset);
   f=Math.max(0,(phase-.56)/.44)
  }
  b.b.position.z=-(1-f)*(b.L+1);b.b.rotation.z=-Math.PI*6*f
 }else if(!explode&&!part){
  let f=1-enter;
  for(const o of prints)if(o.obj.visible){
   let mv=o.at===step||step==12&&o.at===11||step==23&&o.at===21;
   o.obj.position.set(0,0,0);
   if(mv&&S[step].door){
    const side=S[step].side,pivot=new V(side*108,0,o.id===28?133.8:31.8);
    const angle=side*22*rad*Math.min(1,f/.67);
    o.obj.rotation.y=angle;
    o.obj.position.copy(pivot).sub(pivot.clone().applyAxisAngle(new V(0,1,0),angle));
    o.obj.position.x+=side*15*Math.max(0,(.18-enter)/.18);
    o.obj.position.z+=3*Math.min(1,Math.max(0,(.33-enter)/.15));
   }else if(mv&&step>1&&step<25&&o.id<=34){
    if(step==12)o.obj.position.y=62*f;
    else if(step==23)o.obj.position.y=-70*f;
    else if(step==4||step==6||step==7||step==10)o.obj.position.z=36*f;
    else o.obj.position.copy(o.delta).multiplyScalar(.28*f)
   }
  }
  for(let b of hardware)if(b.root.visible){
   b.root.position.copy(b.home);b.b.rotation.z=0;b.b.position.z=0;
   if(step==12&&b.at==11)b.root.position.y+=62*f;
   if(step==4&&b.early&&!bolt){b.root.position.z+=36*f;b.nut.position.set(0,0,b.G).addScaledVector(b.path,16*f)}
   if(b.at==step){b.b.position.z=-f*(b.L+1);b.b.rotation.z=-f*Math.PI*4}
  }
  units.forEach((u,i)=>{u.position.set(0,0,0);if(step==20)u.position.y=-300*f;else if(step==17+i)u.position.z=46*f});
  mountPose(f)
 }
 request()
}
function tick(t){
 if(playing){phase=Math.max(0,Math.min(1,(t-playing)/(isFront(bolt)?4200:2300)));if(phase>=1)playing=0}
 if(anim){const k=Math.min(1,Math.max(0,(t-anim)/(step==20||S[step].door?2400:1150)));enter=k*k*(3-2*k);if(k>=1){anim=0;if(step==20)updateScene()}}
 applyPose();if(playing||anim)requestAnimationFrame(tick)
}
function playBolt(){if(playing){playing=0;drawCut();return}if(phase>=1)phase=0;playing=performance.now()-phase*(isFront(bolt)?4200:2300);requestAnimationFrame(tick)}
function replay(){
 if(part){pick(0);return}
 if(bolt){playBolt();return}
 if(step<2||step===S.length-1){menu('steps');return}
 if(explode){explode=false;updateScene()}
 enter=0;anim=performance.now();if(step==20)updateScene();requestAnimationFrame(tick)
}


let pointers=new Map(),lastPinch=0,startPoint,drag=false;
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);startPoint=[e.clientX,e.clientY];drag=pointers.size>1;lastPinch=0};
canvas.onpointermove=e=>{
 const prev=pointers.get(e.pointerId);if(!prev||!renderer)return;
 const dx=e.clientX-prev[0],dy=e.clientY-prev[1];pointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(Math.hypot(e.clientX-startPoint[0],e.clientY-startPoint[1])>4)drag=true;
 if(pointers.size===2){const [p,q]=[...pointers.values()];let l=Math.hypot(p[0]-q[0],p[1]-q[1]);if(lastPinch)mag(l/lastPinch);lastPinch=l;return}
 if(e.buttons==2||e.shiftKey){const k=cam.top*2/h;pan.addScaledVector(new V().setFromMatrixColumn(cam.matrixWorld,0),-dx*k).addScaledVector(new V().setFromMatrixColumn(cam.matrixWorld,1),dy*k)}
 else{az-=dx*.45;el=Math.max(-89.95,Math.min(89.95,el+dy*.4))}
 request()
};
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId);if(drag||!renderer||e.button!==0)return;
 if(part){pick(0);return}if(bolt)return;
 const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(e.clientX-b.x)/w-1,1-2*(e.clientY-b.y)/h),cam);
 if(metal){let bh=ray.intersectObjects(hardware.filter(o=>o.root.visible).map(o=>o.root),true)[0];if(bh){let m=bh.object;while(m.parent!==scene)m=m.parent;let i=hardware.find(b=>b.root===m)?.i;if(i){go(S[step].pre?4:owner(i),i);return}}}
 let hit=ray.intersectObjects(prints.filter(o=>o.obj.visible).map(o=>o.obj),false)[0];if(hit)pick(hit.object.userData.part)
};
canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.addEventListener('wheel',e=>{e.preventDefault();mag(Math.exp(-e.deltaY*.0014))},{passive:false});
dlg.onclick=e=>{if(e.target===dlg){let b=dlg.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)dlg.close()}};
window.onkeydown=e=>{if(dlg.open||/INPUT|SELECT/.test(e.target.tagName))return;if(e.key=='ArrowLeft')move(-1);if(e.key=='ArrowRight')move(1);if(e.key=='Escape'){if(reading)go(step,0,false);else if(part)pick(0);else if(bolt)go(step,0,false)}};
// Keep the 3D model pinned while the instruction cards scroll independently.
const story=$('story');
let reading=false, storyFrame=0;
function toggleStory(){
 if(reading)go(step,0,false);else startStory(step||1)
}
function stopStory(){
 reading=false;
 story.hidden=true;
 page.hidden=false;
 $('readMode').setAttribute('aria-pressed','false');
 $('readMode').textContent='スクロール';
}
function startStory(first){
 const steps=seq().slice(1);
 if(!steps.includes(first))first=1;
 reading=true;
 story.hidden=false;page.hidden=true;
 $('readMode').setAttribute('aria-pressed','true');
 $('readMode').textContent='詳細表示';
 story.innerHTML=steps.map((i,n)=>{
  const s=S[i], parts=s.ids.map(id=>{
   const [code,title,,q]=D.parts[id];
   return '<i class="sample '+(panels.has(id)?'panel':'frame')+'"></i>'+code+' '+title+' ×'+(s.side?qtyAt(id,i):q)
  });
  if(s.bolts.length)parts.push('M4ボルト ×'+s.bolts.length);
  if(s.pre)parts.push('先入れナット ×'+pre.length);
  if(i===22)parts.push('つまみナット ×4');
  return '<article data-stage="'+i+'"><div class="kicker">STEP '+pad(n+1)+'　/　'+s.group+'<span>'+(n===0?'↓ 下にスクロール':done.has(i)?'確認済み':'')+'</span></div>'+
   '<h2>'+s.title+'</h2><div class="bits">'+parts.join('　')+'</div>'+
   '<ol>'+s.do.map(t=>'<li>'+t+'</li>').join('')+'</ol><div class="tip">'+s.tip+'</div>'+
   '<button class="outline" onclick="go('+i+',0,false)">'+(s.bolts.length||s.pre?'金具の位置と手順を確認':s.door?'扉の着脱を試す':'この工程の詳細を見る')+icon('next')+'</button></article>'
 }).join('');
 const card=story.querySelector('[data-stage="'+first+'"]');
 story.scrollTop=card.offsetTop-story.firstElementChild.offsetTop;
 showCard(card,false);story.focus({preventScroll:true});
}
function showCard(card,animate){
 if(!reading)return;
 const n=+card.dataset.stage;
 story.querySelector('.active')?.classList.remove('active');
 card.classList.add('active');
 go(n,0,animate,true);
 const index=seq().indexOf(n),count=seq().length-1;
 $('foot').innerHTML='<button onclick="storyMove(-1)">'+icon('back')+(index===1?'表紙':'前へ')+'</button>'+
 '<button class="jumper" onclick="go(step,0,false)">'+pad(index)+' / '+count+'　詳細</button>'+
 '<button class="primary" onclick="storyMove(1)">'+(index===count?'表紙へ':'次へ')+icon('next')+'</button>';
}
function storyMove(delta){
 const current=story.querySelector('.active');
 const next=delta>0?current.nextElementSibling:current.previousElementSibling;
 if(!next){go(0);return}
 story.scrollTop=next.offsetTop-story.firstElementChild.offsetTop;
 showCard(next,true);
}
story.addEventListener('scroll',()=>{
 if(!reading||storyFrame)return;
 storyFrame=requestAnimationFrame(()=>{
  storyFrame=0;
  if(!reading)return;
  const line=story.scrollTop+story.clientHeight*.36;
  const card=Array.from(story.children).reverse().find(el=>el.offsetTop<=line)||story.firstElementChild;
  if(+card.dataset.stage!==step)showCard(card,true);
 })
});

new ResizeObserver(request).observe(canvas);
try{init()}catch(e){renderer=null;$('no3d').hidden=false;$('tools').hidden=$('bottom').hidden=true;console.error(e)}
lastStep=+saved.last||0;
const h0=location.hash.match(/^#(V|step-)(\d+)$/i);
if(h0&&h0[1].toLowerCase()=='v'&&owner(+h0[2])>0)go(owner(+h0[2]),+h0[2],false);else go(h0&&seq().includes(+h0[2])?+h0[2]:0,0,false);
