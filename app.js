{
// Shared quiz engine. Each page sets window.QUIZ (data) and window.CFG:
// {key: localStorage prefix, app: backup id, title, per, mins, seed, note, other:{href,label}}
// Optional window.LEARN: [{bai,big,why,cards:[{id,t,kind,body,steps,table,case,tip,ask,src,qs}]}]
const C=window.CFG, D=window.QUIZ||{qs:[],lessons:[]}, Q=D.qs, L=D.lessons, PER=C.per, SECS=C.mins*60;
const keys=q=>'ABCDE'.split('').filter(k=>q.opts[k]!=null);
const LN=window.LEARN||[],CARDS=LN.flatMap(l=>l.cards),byQ={};CARDS.forEach(c=>c.qs.forEach(id=>(byQ[id]??=[]).push(c)));
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(C.key+k);return v?JSON.parse(v):d}catch{return d}},set(k,v){try{localStorage.setItem(C.key+k,JSON.stringify(v))}catch{}}};
// User corrections override the bundled answer; a0 keeps the original
Q.forEach(q=>q.a0=q.a);
function loadFix(){const f=store.get('fix',{});Q.forEach(q=>{q.a=f[q.id]&&q.opts[f[q.id]]!=null?f[q.id]:q.a0})}
function setFix(id,k){const f=store.get('fix',{});if(k===Q[id].a0)delete f[id];else f[id]=k;store.set('fix',f);Q[id].a=k}
loadFix();
let P={};// unsaved edits: id -> letter
const cur=q=>P[q.id]??q.a;
function pend(id,k){if(k===Q[id].a)delete P[id];else P[id]=k}
function saveP(){for(const[id,k]of Object.entries(P))setFix(+id,k);P={}}
// Backup: export/import best scores, wrong list and answer corrections
function backup(){return{app:C.app,v:1,ngay:new Date().toLocaleString('vi-VN'),best:store.get('best',{}),wrong:store.get('wrong',[]),fix:store.get('fix',{}),hieu:store.get('hieu',[])}}
function readBackup(txt){const o=JSON.parse(txt);if(!o||typeof o!=='object'||(o.app&&o.app!==C.app))throw 0;
  const r={best:{},wrong:[],fix:{},hieu:[]},isFull=o.app===C.app;
  for(const[k,v]of Object.entries(isFull?o.best||{}:{}))if(SETS[+k]&&typeof v==='number')r.best[k]=Math.min(10,Math.max(0,v));
  for(const id of isFull&&Array.isArray(o.wrong)?o.wrong:[])if(Q[+id])r.wrong.push(+id);
  for(const id of isFull&&Array.isArray(o.hieu)?o.hieu:[])if(CARDS.some(c=>c.id===id))r.hieu.push(id);
  for(const[id,k]of Object.entries(isFull?o.fix||{}:o))if(Q[+id]&&Q[+id].opts[k]!=null)r.fix[id]=k;
  if(!isFull&&!Object.keys(r.fix).length)throw 0;return r}
function applyBackup(r){const b=store.get('best',{});for(const[k,v]of Object.entries(r.best))b[k]=Math.max(b[k]??0,v);store.set('best',b);
  store.set('wrong',[...new Set([...store.get('wrong',[]),...r.wrong])]);
  store.set('hieu',[...new Set([...store.get('hieu',[]),...r.hieu])]);
  const f=store.get('fix',{});for(const[id,k]of Object.entries(r.fix)){if(k===Q[+id].a0)delete f[id];else f[id]=k}store.set('fix',f);loadFix()}
function savebar(){const n=Object.keys(P).length;return n?`<div class="savebar"><span>Đã chọn sửa ${n} câu — <b>chưa lưu</b></span><button class="btn ghost" data-act="cancel">Huỷ</button><button class="btn" data-act="save">Lưu</button></div>`:''}
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
// Fixed sets: shuffle within each lesson, spread lessons evenly, cut into blocks of PER
const SETS=(()=>{const r=rng(C.seed),keyed=[];
  for(let b=1;b<=L.length;b++){const ids=shuffle(Q.filter(q=>q.bai===b).map(q=>q.id),r);ids.forEach((id,i)=>keyed.push([(i+r())/ids.length,id]))}
  const order=keyed.sort((a,b)=>a[0]-b[0]).map(x=>x[1]),sets=[];
  for(let i=0;i<order.length;i+=PER)sets.push(order.slice(i,i+PER));
  const last=sets[sets.length-1];if(last&&last.length<PER){const pool=shuffle(order.filter(id=>!last.includes(id)),r);last.push(...pool.slice(0,PER-last.length))}
  return sets})();
let S=null,tick=null;
function home(){
  clearInterval(tick);S=null;P={};const best=store.get('best',{}),wrong=store.get('wrong',[]);
  $('#app').innerHTML=`<div class="wrap">
  <div class="hero"><div>${C.other&&!/claude/.test(location.hostname)?`<a class="other" href="${C.other.href}">${esc(C.other.label)}</a>`:''}<h1>${esc(C.title)}</h1>
  <p class="lead">Bộ test ${Q.length} câu trắc nghiệm, chia thành ${SETS.length} đề, mỗi đề ${PER} câu làm trong ${C.mins} phút. Nộp bài để được chấm điểm và xem giải thích từng câu.</p>
  <div class="facts"><div><b>${Q.length}</b><span>câu hỏi</span></div><div><b>${SETS.length}</b><span>đề cố định</span></div><div><b>${Object.keys(best).length}/${SETS.length}</b><span>đề đã làm</span></div></div></div>
  <div class="actions"><button class="btn primary" data-go="rand">Đề ngẫu nhiên<small>${PER} câu bất kỳ trong toàn bộ ngân hàng</small></button>
  <button class="btn" data-go="edit">Sửa đáp án<small>${Object.keys(store.get('fix',{})).length} câu đã sửa · xem câu cần kiểm tra</small></button>
  <button class="btn" data-go="wrong" ${wrong.length?'':'disabled'}>Ôn lại câu đã sai<small>${wrong.length?`${wrong.length} câu trong sổ, lấy tối đa ${PER}`:'Chưa có câu sai nào'}</small></button></div></div>
  <h2>Chọn đề</h2><div class="sets">${SETS.map((s,i)=>{const b=best[i];return`<button class="set" data-set="${i}"><b>Đề ${i+1}</b><span class="s">${PER} câu · ${C.mins} phút</span>${b!=null?`<span class="best ${b>=5?'good':'bad'}">Cao nhất ${b.toFixed(1)}/10</span>`:'<span class="best s">Chưa làm</span>'}</button>`}).join('')}</div>
  ${LN.length?`<section><h2>Hiểu bài</h2><p class="lead">Học bằng sơ đồ: chạm vào từng phần để xem, che nhãn để tự nhớ lại, rồi làm ngay các câu liên quan.</p>
  <div class="lessons">${LN.map(l=>{const n=l.cards.filter(c=>store.get('hieu',[]).includes(c.id)).length;return`<button data-learn="${l.bai}"><span>${esc(L[l.bai-1])}</span><span>${n?`đã hiểu ${n}/${l.cards.length}`:`${l.cards.length} thẻ`}</span></button>`}).join('')}</div></section>`:''}
  <section><h2>Luyện theo bài</h2><p class="lead">Mỗi lượt lấy ngẫu nhiên tối đa ${PER} câu của một bài, vẫn tính giờ ${C.mins} phút.</p>
  <div class="lessons">${L.map((n,i)=>`<button data-les="${i+1}"><span>${esc(n)}</span><span>${Q.filter(q=>q.bai===i+1).length} câu</span></button>`).join('')}</div></section>
  <section id="sl"><h2>Sao lưu và chuyển máy</h2><p class="lead">Lưu điểm cao nhất, danh sách câu sai${LN.length?', thẻ đã hiểu':''} và đáp án đã sửa ra file (hoặc đoạn mã), rồi mở trên máy mới. Dữ liệu nhập vào được gộp với dữ liệu đang có, không xoá gì.</p>
  <div class="filters" style="margin-top:14px"><button data-bk="dl">Tải file sao lưu</button><button data-bk="copy">Sao chép mã</button><label class="filebtn">Mở file sao lưu<input type="file" id="bkf" accept=".json,application/json,text/plain"></label></div>
  <textarea id="bkt" rows="3" placeholder="Hoặc dán mã sao lưu vào đây rồi bấm Nhập"></textarea>
  <div class="filters" style="margin-top:8px"><button data-bk="paste">Nhập từ mã đã dán</button></div><p class="note" id="bkm" role="status"></p></section>
  <p class="note">${esc(C.note)} Nếu thấy đáp án sai, bấm "Sửa đáp án" hoặc sửa ngay khi xem lại bài. Lịch sử điểm và đáp án đã sửa chỉ lưu trên trình duyệt này.</p></div>`;
  $('#app').onclick=e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.set!=null)start(SETS[+t.dataset.set],'Đề '+(+t.dataset.set+1),+t.dataset.set);
    else if(t.dataset.go==='rand')start(shuffle(Q.map(q=>q.id)).slice(0,PER),'Đề ngẫu nhiên');
    else if(t.dataset.go==='edit')editor();
    else if(t.dataset.learn)learn(+t.dataset.learn);
    else if(t.dataset.bk)bk(t.dataset.bk);
    else if(t.dataset.go==='wrong')start(shuffle(store.get('wrong',[])).slice(0,PER),'Ôn câu sai');
    else if(t.dataset.les)start(shuffle(Q.filter(q=>q.bai===+t.dataset.les).map(q=>q.id)).slice(0,PER),L[t.dataset.les-1].split(':')[0]+' – luyện tập')};
  $('#bkf').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(txt=>doImport(txt)).finally(()=>e.target.value='')};
  scrollTo(0,0)}
function bk(a){const msg=s=>{const m=$('#bkm');if(m)m.textContent=s},txt=JSON.stringify(backup());
  if(a==='dl'){try{const u=URL.createObjectURL(new Blob([txt],{type:'application/json'})),l=document.createElement('a');l.href=u;l.download=`${C.app}-${new Date().toLocaleDateString('vi-VN').replace(/\//g,'-')}.json`;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);msg('Đã tải file sao lưu. Nếu trình duyệt chặn tải xuống, dùng "Sao chép mã".')}catch{msg('Không tải được file — dùng "Sao chép mã".')}}
  else if(a==='copy'){$('#bkt').value=txt;(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>msg('Đã sao chép mã sao lưu. Dán nó vào ô này trên máy mới.'),()=>{$('#bkt')?.select();msg('Mã đã hiện trong ô bên trên — chọn và copy thủ công.')})}
  else if(a==='paste')doImport($('#bkt').value)}
function doImport(txt){let r;try{r=readBackup(txt)}catch{$('#bkm').textContent='File hoặc mã sao lưu không hợp lệ, hoặc là của môn khác.';return}
  const nb=Object.keys(r.best).length,nw=r.wrong.length,nf=Object.keys(r.fix).length,nh=r.hieu.length?`, ${r.hieu.length} thẻ đã hiểu`:'';
  confirmBox(`Nhập ${nb} điểm đề, ${nw} câu sai${nh} và ${nf} đáp án đã sửa? Dữ liệu sẽ được gộp với dữ liệu hiện có.`,'Nhập',()=>{applyBackup(r);home();$('#sl').scrollIntoView();$('#bkm').textContent=`Đã nhập: ${nb} điểm đề, ${nw} câu sai${nh}, ${nf} đáp án đã sửa.`})}
function fig(q){return!q.img?'':`<img class="fig" src="${q.img}" alt="Hình minh hoạ của câu hỏi" loading="lazy">${q.img2?`<details class="brite"><summary>Không thấy mũi tên? Xem ảnh tăng sáng</summary><img class="fig" src="${q.img2}" alt="Cùng hình trên, đã tăng tương phản để hiện mũi tên" loading="lazy"></details>`:''}`}
function qHTML(id,i,done){const q=Q[id],ch=S.ans[i];
  return`<div class="q" id="q${i}"><h3><span class="n">${i+1}.</span><span>${esc(q.q)}</span></h3><div class="tag">${esc(L[q.bai-1].split(':')[0])}</div>${fig(q)}
  ${keys(q).map(k=>{let c='';if(done){if(k===q.a)c='right';else if(k===ch)c='wrong'}
   return`<label class="opt ${c}"><input type="radio" name="r${i}" value="${k}" ${ch===k?'checked':''} ${done?'disabled':''}><span class="bub">${k}</span><span>${esc(q.opts[k])}</span></label>`}).join('')}
  ${done?`<div class="exp">${ch?'':'<span style="color:var(--red)">Bỏ trống. </span>'}Đáp án đúng: <b>${q.a}</b>${why(q)}${note(q)}${more(q)}${fixRow(q,ch)}</div>${deep(q)}`:''}</div>`}
function why(q){return !q.e?'':q.d?`<br><span class="alt">Claude nghĩ là <b>${q.d}</b>: ${esc(q.e)}</span>`:q.a===q.a0?' — '+esc(q.e):''}
function note(q){return P[q.id]?`<br><span class="low">Sẽ đổi đáp án ${q.a} → ${P[q.id]} khi bấm Lưu</span>`:q.a!==q.a0?`<br><span class="low edited">Bạn đã sửa đáp án (gốc: ${q.a0})</span>`:q.pen?`<br><span class="low">Trên đề khoanh ${q.pen}, nhưng tra lại thì ${q.a} hợp lý hơn</span>`:q.d?'<br><span class="low">Đáp án khoanh trên đề khác với ý Claude — nên đối chiếu giáo trình</span>':q.c==='low'?`<br><span class="low">Đáp án tham khảo, độ tin cậy thấp — nên đối chiếu giáo trình${q.x?'. '+esc(q.x):''}</span>`:''}
const links=a=>a.map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.t)}</a>`).join(' · ');
function more(q){return(q.k?`<div class="hint"><b>Chỗ khó hiểu của đề:</b> ${esc(q.k)}</div>`:'')+(q.s?`<div class="src">Nguồn đối chiếu: ${links(q.s)}</div>`:'')}
// Study cards: shown inline under reviewed questions and in full on the lesson page
const KIND={'co-che':'Cơ chế','lam-sang':'Lâm sàng','so-sanh':'So sánh','con-so':'Con số','cau-truc':'Cấu trúc'};
function cardBody(c){return`<p>${esc(c.body)}</p>${c.steps?`<ol class="steps">${c.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}
  ${c.table?`<div class="tbl"><table><thead><tr>${c.table.head.map(x=>`<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${c.table.rows.map(w=>`<tr>${w.map((x,i)=>i?`<td>${esc(x)}</td>`:`<th scope="row">${esc(x)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`:''}
  ${c.case?`<div class="case"><b>Tình huống</b>${esc(c.case)}</div>`:''}${c.tip?`<p class="tip"><b>Dễ nhầm / dễ nhớ:</b> ${esc(c.tip)}</p>`:''}
  ${c.ask?`<details class="ask"><summary>Thử nghĩ: ${esc(c.ask.q)}</summary><p>${esc(c.ask.a)}</p></details>`:''}${c.src.length?`<div class="src">Nguồn: ${links(c.src)}</div>`:''}`}
const inline=c=>`<details class="deep" data-c="${c.id}"><summary>Hiểu sâu hơn: ${esc(c.t)}</summary><div></div></details>`;
function deep(q){return(byQ[q.id]||[]).slice(0,2).map(inline).join('')}
const vz=c=>(window.VIZ||{})[c.id],pic=c=>window.vizHTML?vizHTML(vz(c)?.v||vizAuto(c)):'';
// Lesson deck: slide 0 is the map of the lesson, then one card per slide
let deckKey=null;
function learn(b,at=0){
  clearInterval(tick);S=null;const l=LN.find(x=>x.bai===b),i=LN.indexOf(l),n=l.cards.length,known=new Set(store.get('hieu',[])),c=l.cards[at-1],z=c&&vz(c),v=c&&(z?.v||vizAuto(c));
  const cnt=l.cards.filter(c=>known.has(c.id)).length;
  $('#app').innerHTML=`<div class="bar"><div class="in"><span class="t">${esc(L[b-1].split(':')[0])} · đã hiểu ${cnt}/${n} thẻ</span><button class="btn ghost" data-act="home">Về trang chính</button><button class="btn" data-les="${b}">Luyện bài này</button></div></div>
  <div class="wrap deck"><nav class="prog" aria-label="Các thẻ trong bài">${[0,...l.cards].map((x,j)=>`<button data-at="${j}" class="${j&&known.has(x.id)?'kn':''}" aria-current="${j===at}" aria-label="${j?'Thẻ '+j+': '+esc(x.t):'Bản đồ bài'}"></button>`).join('')}</nav>
  ${!c?`<div class="slide"><h1 style="font-size:clamp(28px,4vw,40px)">${esc(L[b-1])}</h1><p class="keyl">${esc(l.big)}</p><p class="lead"><b>Gặp ở đâu:</b> ${esc(l.why)}</p>
    <div class="cover">${l.cards.map((x,j)=>`<button data-at="${j+1}" class="${known.has(x.id)?'kn':''}"><i>${j+1}</i><span>${esc(x.t)}</span></button>`).join('')}</div></div>`
  :`<article class="slide"><div class="kind">${KIND[c.kind]||'Kiến thức'} · ${at}/${n}</div><h2>${esc(c.t)}</h2>${pic(c)}
    ${v?`<div class="vtools"><button data-hide aria-pressed="false">Che nhãn để tự nhớ</button><button data-try="${at-1}">Làm ${c.qs.length} câu liên quan</button></div>`:`<div class="vtools"><button data-try="${at-1}">Làm ${c.qs.length} câu liên quan</button></div>`}
    <p class="keyl">${esc(z?.key||c.body.split(/(?<=[.!?])\s/)[0])}</p>
    ${c.ask?`<details class="ask"><summary>Thử nghĩ: ${esc(c.ask.q)}</summary><p>${esc(c.ask.a)}</p></details>`:''}
    ${c.case?`<details class="deep"><summary>Tình huống thực tế</summary><div><p>${esc(c.case)}</p></div></details>`:''}
    <details class="deep"><summary>Đọc kỹ hơn</summary><div>${cardBody({...c,ask:null,case:null})}</div></details></article>`}
  <div class="nav"><button data-at="${at-1}" ${at?'':'disabled'}>← Trước</button>${at<n?`<button class="go" data-at="${at+1}" ${c?`data-ok="${c.id}"`:''}>${c?'Đã hiểu, tiếp →':'Bắt đầu →'}</button>`:`<button class="go" data-ok="${c.id}" data-learn="${LN[i+1]?LN[i+1].bai:0}">${LN[i+1]?'Xong, sang '+esc(L[LN[i+1].bai-1].split(':')[0])+' →':'Xong bài cuối'}</button>`}</div></div>`;
  const ok=id=>{if(id){known.add(id);store.set('hieu',[...known])}},go=j=>{if(j>=0&&j<=n)learn(b,j)};
  $('#app').onchange=null;
  $('#app').onclick=e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
    if(d.hide!=null){const f=$('.viz'),on=f.classList.toggle('hide');f.querySelectorAll('.show').forEach(x=>x.classList.remove('show'));t.setAttribute('aria-pressed',on);f.querySelector('figcaption').textContent=on?'Đoán từng nhãn rồi chạm để kiểm tra.':''}
    else if(d.at!=null){ok(d.ok);go(+d.at)}
    else if(d.learn!=null){ok(d.ok);+d.learn?learn(+d.learn):home()}
    else if(d.try){start(shuffle(c.qs).slice(0,PER),c.t,null,Math.min(PER,c.qs.length)*60,()=>learn(b,at))}
    else if(d.les)start(shuffle(Q.filter(q=>q.bai===b).map(q=>q.id)).slice(0,PER),L[b-1].split(':')[0]+' – luyện tập',null,SECS,()=>learn(b,at));
    else if(d.act==='home')home()};
  deckKey=e=>{if(!$('.deck')||$('.modal')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='ArrowRight')go(at+1);else if(e.key==='ArrowLeft')go(at-1)};
  scrollTo(0,0)}
document.addEventListener('keydown',e=>deckKey&&deckKey(e));
if(window.vizBind)vizBind(document);
// Fill inline study cards only when opened: a result page can hold more than a hundred
document.addEventListener('toggle',e=>{const d=e.target;if(d.open&&d.dataset&&d.dataset.c){const c=CARDS.find(c=>c.id===d.dataset.c);d.lastElementChild.innerHTML=pic(c)+cardBody(c);delete d.dataset.c}},true);
function fixRow(q,ch){return`${ch&&ch!==q.a&&cur(q)!==ch?`<button class="mine" data-fix="${q.id}:${ch}">Đáp án của tôi (${ch}) mới đúng — sửa lại</button>`:''}<div class="fix"><span>Sửa đáp án đúng:</span>${keys(q).map(k=>`<button data-fix="${q.id}:${k}" aria-pressed="${cur(q)===k}" class="${P[q.id]===k?'pending':''}">${k}</button>`).join('')}</div>`}
function sheet(done){return S.ids.map((id,i)=>{let c='';if(done)c=!S.ans[i]?'skip':S.ans[i]===Q[id].a?'ok':'no';else if(S.ans[i])c='done';return`<button class="${c}" data-jump="${i}" aria-label="Câu ${i+1}">${i+1}</button>`}).join('')}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function start(ids,title,setIdx,secs=SECS,back=null){
  S={ids,title,setIdx,secs,back,ans:Array(ids.length).fill(null),end:Date.now()+secs*1000,t0:Date.now()};
  $('#app').innerHTML=`<div class="bar"><div class="in"><span class="t">${esc(title)} · ${ids.length} câu</span><span class="timer" id="tm">${fmt(secs)}</span>
  <button class="btn ghost" data-act="quit">Thoát</button><button class="btn" data-act="submit">Nộp bài</button></div></div>
  <div class="wrap exam"><div>${ids.map((id,i)=>qHTML(id,i,false)).join('')}<button class="btn primary" data-act="submit" style="width:100%;text-align:center">Nộp bài</button></div>
  <aside class="sheet ${ids.length>40?'many':''}"><p id="cnt">Đã làm 0/${ids.length}</p><div class="grid" id="grid">${sheet(false)}</div></aside></div>`;
  $('#app').onchange=e=>{if(e.target.type!=='radio')return;S.ans[+e.target.name.slice(1)]=e.target.value;$('#grid').innerHTML=sheet(false);$('#cnt').textContent=`Đã làm ${S.ans.filter(Boolean).length}/${ids.length}`};
  $('#app').onclick=e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.jump!=null)$('#q'+t.dataset.jump).scrollIntoView({behavior:'smooth'});
    else if(t.dataset.act==='submit'){const left=S.ans.filter(a=>!a).length;confirmBox(left?`Bạn còn ${left} câu chưa làm. Vẫn nộp bài?`:'Nộp bài và xem kết quả?','Nộp bài',finish)}
    else if(t.dataset.act==='quit')confirmBox('Thoát sẽ huỷ bài đang làm. Thoát?','Thoát',S.back||home)};
  clearInterval(tick);tick=setInterval(()=>{const s=Math.max(0,Math.round((S.end-Date.now())/1000)),el=$('#tm');if(!el)return;el.textContent=fmt(s);el.classList.toggle('low',s<=60);if(s<=0)finish(true)},500);
  scrollTo(0,0)}
function confirmBox(msg,ok,fn){const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div role="dialog" aria-modal="true"><p style="margin:0">${esc(msg)}</p><div class="acts"><button class="btn" data-x>Huỷ</button><button class="btn primary" data-y>${esc(ok)}</button></div></div>`;
  document.body.append(m);m.querySelector('[data-y]').focus();
  m.onclick=e=>{if(e.target.closest('[data-y]')){m.remove();fn()}else if(e.target===m||e.target.closest('[data-x]'))m.remove()}}
function finish(timeout){
  clearInterval(tick);document.querySelectorAll('.modal').forEach(m=>m.remove());
  const n=S.ids.length,right=S.ids.filter((id,i)=>S.ans[i]===Q[id].a).length,score=Math.round(right/n*100)/10;
  S.used=Math.min(S.secs,Math.round((Date.now()-S.t0)/1000));S.timeout=timeout===true;S.filter='all';
  if(S.setIdx!=null){const b=store.get('best',{});b[S.setIdx]=Math.max(b[S.setIdx]??0,score);store.set('best',b)}
  const w=new Set(store.get('wrong',[]));S.ids.forEach((id,i)=>S.ans[i]===Q[id].a?w.delete(id):w.add(id));store.set('wrong',[...w]);
  result();scrollTo(0,0)}
function result(){
  const n=S.ids.length,right=S.ids.filter((id,i)=>S.ans[i]===Q[id].a).length,score=Math.round(right/n*100)/10;
  const by={};S.ids.forEach((id,i)=>{const b=Q[id].bai;by[b]??=[0,0];by[b][1]++;if(S.ans[i]===Q[id].a)by[b][0]++});
  const miss={};S.ids.forEach((id,i)=>{if(S.ans[i]!==Q[id].a)(byQ[id]||[]).slice(0,1).forEach(c=>miss[c.id]=(miss[c.id]||0)+1)});
  const again=CARDS.filter(c=>miss[c.id]).sort((a,b)=>miss[b.id]-miss[a.id]).slice(0,5);
  const skipped=S.ans.filter(a=>!a).length,need=id=>Q[id].c==='low'||Q[id].a!==Q[id].a0,nChk=S.ids.filter(need).length,nEd=S.ids.filter(id=>Q[id].a!==Q[id].a0).length;
  $('#app').innerHTML=`<div class="bar"><div class="in"><span class="t">${esc(S.title)} · Kết quả</span><button class="btn ghost" data-act="home">${S.back?'Về thẻ kiến thức':'Về trang chính'}</button><button class="btn" data-act="again">Làm lại đề này</button></div></div>
  <div class="wrap"><div class="result"><div class="stamp ${score>=5?'pass':''}"><div><b>${score.toFixed(1)}</b><span>điểm / 10</span></div></div>
  <div><h1 style="font-size:clamp(28px,4vw,40px)">${score>=8?'Rất tốt!':score>=5?'Đạt yêu cầu':'Cần ôn thêm'}</h1>
  <p class="lead">Đúng ${right}/${n} câu · sai ${n-right-skipped} · bỏ trống ${skipped} · thời gian ${fmt(S.used)}${S.timeout?' (hết giờ, tự nộp)':''}</p>
  <div class="rows">${Object.keys(by).sort((a,b)=>a-b).map(b=>`<div class="row"><span>${esc(L[b-1])}</span><span class="meter"><i style="width:${by[b][0]/by[b][1]*100}%"></i></span><span>${by[b][0]}/${by[b][1]}</span></div>`).join('')}</div></div></div>
  <div class="callout"><div><b>Thấy đáp án chưa đúng?</b> Dưới mỗi câu có nút sửa: bấm "Đáp án của tôi mới đúng" hoặc chọn lại đáp án, rồi bấm <b>Lưu</b>. Chỉ khi lưu thì điểm bài này mới được chấm lại và mọi đề sau dùng đáp án đã sửa; không lưu thì giữ nguyên.${nEd?` <b>${nEd} câu trong bài đã được sửa.</b>`:''}</div><button class="btn" data-f="check">Soát đáp án bài này</button></div>
  ${again.length?`<section class="relearn"><h2>Nên hiểu lại</h2><p class="lead">Những ý đứng sau các câu bạn làm sai hoặc bỏ trống.</p>${again.map(inline).join('')}</section>`:''}
  <div class="exam"><div><div class="filters"><button data-f="all" aria-pressed="${S.filter==='all'}">Tất cả</button><button data-f="bad" aria-pressed="${S.filter==='bad'}">Sai và bỏ trống (${n-right})</button><button data-f="check" aria-pressed="${S.filter==='check'}">Cần soát đáp án (${nChk})</button></div><div id="rv"></div></div>
  <aside class="sheet ${n>40?'many':''}"><p>Xanh: đúng · Đỏ: sai · Viền: bỏ trống</p><div class="grid">${sheet(true)}</div></aside></div></div>${savebar()}`;
  $('#rv').innerHTML=S.ids.map((id,i)=>(S.filter==='bad'&&S.ans[i]===Q[id].a)||(S.filter==='check'&&!need(id))?'':qHTML(id,i,true)).join('')||`<p class="lead">${S.filter==='check'?'Bài này không có câu nào cần soát.':'Không có câu sai. Tuyệt vời!'}</p>`;
  $('#app').onchange=null;
  $('#app').onclick=e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.f){S.filter=t.dataset.f;result();if(t.closest('.callout'))$('.filters').scrollIntoView({behavior:'smooth'})}
    else if(t.dataset.fix){const[id,k]=t.dataset.fix.split(':');pend(+id,k);const y=scrollY;result();scrollTo(0,y)}
    else if(t.dataset.act==='save'||t.dataset.act==='cancel'){t.dataset.act==='save'?saveP():P={};const y=scrollY;result();scrollTo(0,y)}
    else if(t.dataset.jump!=null){if(!$('#q'+t.dataset.jump)){S.filter='all';result()}$('#q'+t.dataset.jump).scrollIntoView({behavior:'smooth'})}
    else if(t.dataset.act==='home'||t.dataset.act==='again'){const go=t.dataset.act==='home'?S.back||home:()=>{P={};start(S.ids,S.title,S.setIdx,S.secs,S.back)};Object.keys(P).length?confirmBox('Các đáp án bạn chọn sửa chưa được lưu và sẽ bị bỏ. Tiếp tục?','Bỏ thay đổi',go):go()}}}
// Answer editor: browse every question, change its correct answer, export/import corrections
let E={f:'low',b:0,s:'',lim:40};
function editor(){
  clearInterval(tick);const fix=store.get('fix',{}),nFix=Object.keys(fix).length,nLow=Q.filter(q=>q.c==='low').length;
  $('#app').innerHTML=`<div class="bar"><div class="in"><span class="t">Sửa đáp án · đã sửa ${nFix} câu</span><button class="btn ghost" data-act="home">Về trang chính</button></div></div>
  <div class="wrap"><h1 style="font-size:clamp(28px,4vw,40px)">Sửa đáp án</h1>
  <p class="lead">Bấm vào phương án đúng rồi bấm <b>Lưu</b> ở thanh dưới cùng; không lưu thì không có gì thay đổi. Đáp án đã sửa được dùng để chấm mọi đề và lưu trên trình duyệt này. Dùng "Sao chép" để mang sang máy khác hoặc gửi lại cho Claude cập nhật file gốc.</p>
  <div class="tools"><input id="es" type="search" placeholder="Tìm theo nội dung câu hỏi…" value="${esc(E.s)}">
  <select id="eb"><option value="0">Tất cả các bài</option>${L.map((n,i)=>`<option value="${i+1}" ${E.b===i+1?'selected':''}>${esc(n)}</option>`).join('')}</select></div>
  <div class="filters"><button data-ef="low" aria-pressed="${E.f==='low'}">Cần kiểm tra (${nLow})</button><button data-ef="fixed" aria-pressed="${E.f==='fixed'}">Đã sửa (${nFix})</button><button data-ef="all" aria-pressed="${E.f==='all'}">Tất cả (${Q.length})</button></div>
  <div id="el"></div>
  <section><h2>Sao lưu đáp án đã sửa</h2><div class="filters"><button data-act="copy">Sao chép</button><button data-act="import">Nhập từ bản sao</button><button data-act="reset" ${nFix?'':'disabled'}>Khôi phục đáp án gốc</button></div>
  <textarea id="ex" rows="4" placeholder='Dán bản sao dạng {"12":"B","40":"C"} rồi bấm "Nhập từ bản sao"'></textarea><p class="note" id="msg"></p></section></div>${savebar()}`;
  list();
  $('#es').oninput=e=>{E.s=e.target.value;E.lim=40;list()};
  $('#eb').onchange=e=>{E.b=+e.target.value;E.lim=40;list()};
  $('#app').onclick=e=>{const t=e.target.closest('button');if(!t)return;const msg=s=>$('#msg').textContent=s;
    if(t.dataset.ef){E.f=t.dataset.ef;E.lim=40;editor()}
    else if(t.dataset.fix){const[id,k]=t.dataset.fix.split(':');pend(+id,k);const y=scrollY;editor();scrollTo(0,y)}
    else if(t.dataset.act==='save'||t.dataset.act==='cancel'){t.dataset.act==='save'?saveP():P={};const y=scrollY;editor();scrollTo(0,y)}
    else if(t.dataset.act==='more'){E.lim+=40;list()}
    else if(t.dataset.act==='home'){Object.keys(P).length?confirmBox('Các đáp án bạn chọn sửa chưa được lưu và sẽ bị bỏ. Tiếp tục?','Bỏ thay đổi',home):home()}
    else if(t.dataset.act==='copy'){const s=JSON.stringify(store.get('fix',{}));$('#ex').value=s;navigator.clipboard?.writeText(s).then(()=>msg('Đã sao chép vào bộ nhớ tạm.'),()=>msg('Không sao chép tự động được — hãy chọn và copy nội dung trong ô bên dưới.'))}
    else if(t.dataset.act==='import'){try{const o=JSON.parse($('#ex').value),f=store.get('fix',{});let c=0;for(const[id,k]of Object.entries(o)){const q=Q[+id];if(q&&q.opts[k]!=null){if(k===q.a0)delete f[id];else f[id]=k;c++}}store.set('fix',f);loadFix();editor();$('#msg').textContent=`Đã nhập ${c} đáp án.`}catch{msg('Nội dung không hợp lệ.')}}
    else if(t.dataset.act==='reset')confirmBox('Xoá mọi đáp án bạn đã sửa và dùng lại đáp án gốc?','Khôi phục',()=>{store.set('fix',{});loadFix();editor()})};
  scrollTo(0,0)}
function list(){
  const fix=store.get('fix',{}),s=E.s.trim().toLowerCase();
  const r=Q.filter(q=>(E.f==='all'||(E.f==='low'?q.c==='low':fix[q.id]))&&(!E.b||q.bai===E.b)&&(!s||(q.q+' '+Object.values(q.opts).join(' ')).toLowerCase().includes(s)));
  $('#el').innerHTML=r.slice(0,E.lim).map(q=>`<div class="q"><h3><span class="n">#${q.id+1}</span><span>${esc(q.q)}</span></h3><div class="tag">${esc(L[q.bai-1].split(':')[0])}</div>${fig(q)}
  ${keys(q).map(k=>`<button class="opt ${k===cur(q)?'right':''} ${P[q.id]===k?'pending':''}" data-fix="${q.id}:${k}"><span class="bub">${k}</span><span>${esc(q.opts[k])}</span></button>`).join('')}
  <div class="exp">Đang dùng đáp án <b>${q.a}</b>${why(q)}${note(q)}${more(q)}</div>${deep(q)}</div>`).join('')
  +(r.length>E.lim?`<button class="btn" data-act="more" style="width:100%;text-align:center">Xem thêm (${r.length-E.lim} câu)</button>`:'')
  ||'<p class="lead">Không có câu nào khớp.</p>'}
if(!Q.length)$('#app').innerHTML='<div class="wrap"><p>Không tải được dữ liệu câu hỏi. Hãy để các file .js cùng thư mục với trang này.</p></div>';else home();
}
