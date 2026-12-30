{
// Shared quiz engine. Each page sets window.QUIZ (data) and window.CFG:
// {key: localStorage prefix, app: backup id, title, per, mins, seed, note, other:{href,label}}
const C=window.CFG, D=window.QUIZ||{qs:[],lessons:[]}, Q=D.qs, L=D.lessons, PER=C.per, SECS=C.mins*60;
const keys=q=>'ABCDE'.split('').filter(k=>q.opts[k]!=null);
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
function backup(){return{app:C.app,v:1,ngay:new Date().toLocaleString('vi-VN'),best:store.get('best',{}),wrong:store.get('wrong',[]),fix:store.get('fix',{})}}
function readBackup(txt){const o=JSON.parse(txt);if(!o||typeof o!=='object'||(o.app&&o.app!==C.app))throw 0;
  const r={best:{},wrong:[],fix:{}},isFull=o.app===C.app;
  for(const[k,v]of Object.entries(isFull?o.best||{}:{}))if(SETS[+k]&&typeof v==='number')r.best[k]=Math.min(10,Math.max(0,v));
  for(const id of isFull&&Array.isArray(o.wrong)?o.wrong:[])if(Q[+id])r.wrong.push(+id);
  for(const[id,k]of Object.entries(isFull?o.fix||{}:o))if(Q[+id]&&Q[+id].opts[k]!=null)r.fix[id]=k;
  if(!isFull&&!Object.keys(r.fix).length)throw 0;return r}
function applyBackup(r){const b=store.get('best',{});for(const[k,v]of Object.entries(r.best))b[k]=Math.max(b[k]??0,v);store.set('best',b);
  store.set('wrong',[...new Set([...store.get('wrong',[]),...r.wrong])]);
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
  <section><h2>Luyện theo bài</h2><p class="lead">Mỗi lượt lấy ngẫu nhiên tối đa ${PER} câu của một bài, vẫn tính giờ ${C.mins} phút.</p>
  <div class="lessons">${L.map((n,i)=>`<button data-les="${i+1}"><span>${esc(n)}</span><span>${Q.filter(q=>q.bai===i+1).length} câu</span></button>`).join('')}</div></section>
  <section id="sl"><h2>Sao lưu và chuyển máy</h2><p class="lead">Lưu điểm cao nhất, danh sách câu sai và đáp án đã sửa ra file (hoặc đoạn mã), rồi mở trên máy mới. Dữ liệu nhập vào được gộp với dữ liệu đang có, không xoá gì.</p>
  <div class="filters" style="margin-top:14px"><button data-bk="dl">Tải file sao lưu</button><button data-bk="copy">Sao chép mã</button><label class="filebtn">Mở file sao lưu<input type="file" id="bkf" accept=".json,application/json,text/plain"></label></div>
  <textarea id="bkt" rows="3" placeholder="Hoặc dán mã sao lưu vào đây rồi bấm Nhập"></textarea>
  <div class="filters" style="margin-top:8px"><button data-bk="paste">Nhập từ mã đã dán</button></div><p class="note" id="bkm" role="status"></p></section>
  <p class="note">${esc(C.note)} Nếu thấy đáp án sai, bấm "Sửa đáp án" hoặc sửa ngay khi xem lại bài. Lịch sử điểm và đáp án đã sửa chỉ lưu trên trình duyệt này.</p></div>`;
  $('#app').onclick=e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.set!=null)start(SETS[+t.dataset.set],'Đề '+(+t.dataset.set+1),+t.dataset.set);
    else if(t.dataset.go==='rand')start(shuffle(Q.map(q=>q.id)).slice(0,PER),'Đề ngẫu nhiên');
    else if(t.dataset.go==='edit')editor();
    else if(t.dataset.bk)bk(t.dataset.bk);
    else if(t.dataset.go==='wrong')start(shuffle(store.get('wrong',[])).slice(0,PER),'Ôn câu sai');
    else if(t.dataset.les)start(shuffle(Q.filter(q=>q.bai===+t.dataset.les).map(q=>q.id)).slice(0,PER),L[t.dataset.les-1].split(':')[0]+' – luyện tập')};
  $('#bkf').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(txt=>doImport(txt)).finally(()=>e.target.value='')};
  scrollTo(0,0)}
function bk(a){const msg=s=>$('#bkm').textContent=s,txt=JSON.stringify(backup());
  if(a==='dl'){try{const u=URL.createObjectURL(new Blob([txt],{type:'application/json'})),l=document.createElement('a');l.href=u;l.download=`${C.app}-${new Date().toLocaleDateString('vi-VN').replace(/\//g,'-')}.json`;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);msg('Đã tải file sao lưu. Nếu trình duyệt chặn tải xuống, dùng "Sao chép mã".')}catch{msg('Không tải được file — dùng "Sao chép mã".')}}
  else if(a==='copy'){$('#bkt').value=txt;(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>msg('Đã sao chép mã sao lưu. Dán nó vào ô này trên máy mới.'),()=>{$('#bkt').select();msg('Mã đã hiện trong ô bên trên — chọn và copy thủ công.')})}
  else if(a==='paste')doImport($('#bkt').value)}
function doImport(txt){let r;try{r=readBackup(txt)}catch{$('#bkm').textContent='File hoặc mã sao lưu không hợp lệ, hoặc là của môn khác.';return}
  const nb=Object.keys(r.best).length,nw=r.wrong.length,nf=Object.keys(r.fix).length;
  confirmBox(`Nhập ${nb} điểm đề, ${nw} câu sai và ${nf} đáp án đã sửa? Dữ liệu sẽ được gộp với dữ liệu hiện có.`,'Nhập',()=>{applyBackup(r);home();$('#sl').scrollIntoView();$('#bkm').textContent=`Đã nhập: ${nb} điểm đề, ${nw} câu sai, ${nf} đáp án đã sửa.`})}
function qHTML(id,i,done){const q=Q[id],ch=S.ans[i];
  return`<div class="q" id="q${i}"><h3><span class="n">${i+1}.</span><span>${esc(q.q)}</span></h3><div class="tag">${esc(L[q.bai-1].split(':')[0])}</div>${q.img?`<img class="fig" src="${q.img}" alt="Hình minh hoạ của câu hỏi" loading="lazy">`:''}
  ${keys(q).map(k=>{let c='';if(done){if(k===q.a)c='right';else if(k===ch)c='wrong'}
   return`<label class="opt ${c}"><input type="radio" name="r${i}" value="${k}" ${ch===k?'checked':''} ${done?'disabled':''}><span class="bub">${k}</span><span>${esc(q.opts[k])}</span></label>`}).join('')}
  ${done?`<div class="exp">${ch?'':'<span style="color:var(--red)">Bỏ trống. </span>'}Đáp án đúng: <b>${q.a}</b>${why(q)}${note(q)}${fixRow(q,ch)}</div>`:''}</div>`}
function why(q){return !q.e?'':q.d?`<br><span class="alt">Claude nghĩ là <b>${q.d}</b>: ${esc(q.e)}</span>`:q.a===q.a0?' — '+esc(q.e):''}
function note(q){return P[q.id]?`<br><span class="low">Sẽ đổi đáp án ${q.a} → ${P[q.id]} khi bấm Lưu</span>`:q.a!==q.a0?`<br><span class="low edited">Bạn đã sửa đáp án (gốc: ${q.a0})</span>`:q.pen?`<br><span class="low">Trên đề khoanh ${q.pen}, có vẻ khoanh nhầm — nên đối chiếu giáo trình</span>`:q.d?'<br><span class="low">Đáp án khoanh trên đề khác với ý Claude — nên đối chiếu giáo trình</span>':q.c==='low'?`<br><span class="low">Đáp án tham khảo, độ tin cậy thấp — nên đối chiếu giáo trình${q.x?'. '+esc(q.x):''}</span>`:''}
function fixRow(q,ch){return`${ch&&ch!==q.a&&cur(q)!==ch?`<button class="mine" data-fix="${q.id}:${ch}">Đáp án của tôi (${ch}) mới đúng — sửa lại</button>`:''}<div class="fix"><span>Sửa đáp án đúng:</span>${keys(q).map(k=>`<button data-fix="${q.id}:${k}" aria-pressed="${cur(q)===k}" class="${P[q.id]===k?'pending':''}">${k}</button>`).join('')}</div>`}
function sheet(done){return S.ids.map((id,i)=>{let c='';if(done)c=!S.ans[i]?'skip':S.ans[i]===Q[id].a?'ok':'no';else if(S.ans[i])c='done';return`<button class="${c}" data-jump="${i}" aria-label="Câu ${i+1}">${i+1}</button>`}).join('')}
function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function start(ids,title,setIdx){
  S={ids,title,setIdx,ans:Array(ids.length).fill(null),end:Date.now()+SECS*1000,t0:Date.now()};
  $('#app').innerHTML=`<div class="bar"><div class="in"><span class="t">${esc(title)} · ${ids.length} câu</span><span class="timer" id="tm">${fmt(SECS)}</span>
  <button class="btn ghost" data-act="quit">Thoát</button><button class="btn" data-act="submit">Nộp bài</button></div></div>
  <div class="wrap exam"><div>${ids.map((id,i)=>qHTML(id,i,false)).join('')}<button class="btn primary" data-act="submit" style="width:100%;text-align:center">Nộp bài</button></div>
  <aside class="sheet ${ids.length>40?'many':''}"><p id="cnt">Đã làm 0/${ids.length}</p><div class="grid" id="grid">${sheet(false)}</div></aside></div>`;
  $('#app').onchange=e=>{if(e.target.type!=='radio')return;S.ans[+e.target.name.slice(1)]=e.target.value;$('#grid').innerHTML=sheet(false);$('#cnt').textContent=`Đã làm ${S.ans.filter(Boolean).length}/${ids.length}`};
  $('#app').onclick=e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.jump!=null)$('#q'+t.dataset.jump).scrollIntoView({behavior:'smooth'});
    else if(t.dataset.act==='submit'){const left=S.ans.filter(a=>!a).length;confirmBox(left?`Bạn còn ${left} câu chưa làm. Vẫn nộp bài?`:'Nộp bài và xem kết quả?','Nộp bài',finish)}
    else if(t.dataset.act==='quit')confirmBox('Thoát sẽ huỷ bài đang làm. Thoát?','Thoát',home)};
  clearInterval(tick);tick=setInterval(()=>{const s=Math.max(0,Math.round((S.end-Date.now())/1000)),el=$('#tm');if(!el)return;el.textContent=fmt(s);el.classList.toggle('low',s<=60);if(s<=0)finish(true)},500);
  scrollTo(0,0)}
function confirmBox(msg,ok,fn){const m=document.createElement('div');m.className='modal';
  m.innerHTML=`<div role="dialog" aria-modal="true"><p style="margin:0">${esc(msg)}</p><div class="acts"><button class="btn" data-x>Huỷ</button><button class="btn primary" data-y>${esc(ok)}</button></div></div>`;
  document.body.append(m);m.querySelector('[data-y]').focus();
  m.onclick=e=>{if(e.target.closest('[data-y]')){m.remove();fn()}else if(e.target===m||e.target.closest('[data-x]'))m.remove()}}
function finish(timeout){
  clearInterval(tick);document.querySelectorAll('.modal').forEach(m=>m.remove());
  const n=S.ids.length,right=S.ids.filter((id,i)=>S.ans[i]===Q[id].a).length,score=Math.round(right/n*100)/10;
  S.used=Math.min(SECS,Math.round((Date.now()-S.t0)/1000));S.timeout=timeout===true;S.filter='all';
  if(S.setIdx!=null){const b=store.get('best',{});b[S.setIdx]=Math.max(b[S.setIdx]??0,score);store.set('best',b)}
  const w=new Set(store.get('wrong',[]));S.ids.forEach((id,i)=>S.ans[i]===Q[id].a?w.delete(id):w.add(id));store.set('wrong',[...w]);
  result();scrollTo(0,0)}
function result(){
  const n=S.ids.length,right=S.ids.filter((id,i)=>S.ans[i]===Q[id].a).length,score=Math.round(right/n*100)/10;
  const by={};S.ids.forEach((id,i)=>{const b=Q[id].bai;by[b]??=[0,0];by[b][1]++;if(S.ans[i]===Q[id].a)by[b][0]++});
  const skipped=S.ans.filter(a=>!a).length,need=id=>Q[id].c==='low'||Q[id].a!==Q[id].a0,nChk=S.ids.filter(need).length,nEd=S.ids.filter(id=>Q[id].a!==Q[id].a0).length;
  $('#app').innerHTML=`<div class="bar"><div class="in"><span class="t">${esc(S.title)} · Kết quả</span><button class="btn ghost" data-act="home">Về trang chính</button><button class="btn" data-act="again">Làm lại đề này</button></div></div>
  <div class="wrap"><div class="result"><div class="stamp ${score>=5?'pass':''}"><div><b>${score.toFixed(1)}</b><span>điểm / 10</span></div></div>
  <div><h1 style="font-size:clamp(28px,4vw,40px)">${score>=8?'Rất tốt!':score>=5?'Đạt yêu cầu':'Cần ôn thêm'}</h1>
  <p class="lead">Đúng ${right}/${n} câu · sai ${n-right-skipped} · bỏ trống ${skipped} · thời gian ${fmt(S.used)}${S.timeout?' (hết giờ, tự nộp)':''}</p>
  <div class="rows">${Object.keys(by).sort((a,b)=>a-b).map(b=>`<div class="row"><span>${esc(L[b-1])}</span><span class="meter"><i style="width:${by[b][0]/by[b][1]*100}%"></i></span><span>${by[b][0]}/${by[b][1]}</span></div>`).join('')}</div></div></div>
  <div class="callout"><div><b>Thấy đáp án chưa đúng?</b> Dưới mỗi câu có nút sửa: bấm "Đáp án của tôi mới đúng" hoặc chọn lại đáp án, rồi bấm <b>Lưu</b>. Chỉ khi lưu thì điểm bài này mới được chấm lại và mọi đề sau dùng đáp án đã sửa; không lưu thì giữ nguyên.${nEd?` <b>${nEd} câu trong bài đã được sửa.</b>`:''}</div><button class="btn" data-f="check">Soát đáp án bài này</button></div>
  <div class="exam"><div><div class="filters"><button data-f="all" aria-pressed="${S.filter==='all'}">Tất cả</button><button data-f="bad" aria-pressed="${S.filter==='bad'}">Sai và bỏ trống (${n-right})</button><button data-f="check" aria-pressed="${S.filter==='check'}">Cần soát đáp án (${nChk})</button></div><div id="rv"></div></div>
  <aside class="sheet ${n>40?'many':''}"><p>Xanh: đúng · Đỏ: sai · Viền: bỏ trống</p><div class="grid">${sheet(true)}</div></aside></div></div>${savebar()}`;
  $('#rv').innerHTML=S.ids.map((id,i)=>(S.filter==='bad'&&S.ans[i]===Q[id].a)||(S.filter==='check'&&!need(id))?'':qHTML(id,i,true)).join('')||`<p class="lead">${S.filter==='check'?'Bài này không có câu nào cần soát.':'Không có câu sai. Tuyệt vời!'}</p>`;
  $('#app').onchange=null;
  $('#app').onclick=e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.f){S.filter=t.dataset.f;result();if(t.closest('.callout'))$('.filters').scrollIntoView({behavior:'smooth'})}
    else if(t.dataset.fix){const[id,k]=t.dataset.fix.split(':');pend(+id,k);const y=scrollY;result();scrollTo(0,y)}
    else if(t.dataset.act==='save'||t.dataset.act==='cancel'){t.dataset.act==='save'?saveP():P={};const y=scrollY;result();scrollTo(0,y)}
    else if(t.dataset.jump!=null){if(!$('#q'+t.dataset.jump)){S.filter='all';result()}$('#q'+t.dataset.jump).scrollIntoView({behavior:'smooth'})}
    else if(t.dataset.act==='home'||t.dataset.act==='again'){const go=t.dataset.act==='home'?home:()=>{P={};start(S.ids,S.title,S.setIdx)};Object.keys(P).length?confirmBox('Các đáp án bạn chọn sửa chưa được lưu và sẽ bị bỏ. Tiếp tục?','Bỏ thay đổi',go):go()}}}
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
  $('#el').innerHTML=r.slice(0,E.lim).map(q=>`<div class="q"><h3><span class="n">#${q.id+1}</span><span>${esc(q.q)}</span></h3><div class="tag">${esc(L[q.bai-1].split(':')[0])}</div>${q.img?`<img class="fig" src="${q.img}" alt="Hình minh hoạ của câu hỏi" loading="lazy">`:''}
  ${keys(q).map(k=>`<button class="opt ${k===cur(q)?'right':''} ${P[q.id]===k?'pending':''}" data-fix="${q.id}:${k}"><span class="bub">${k}</span><span>${esc(q.opts[k])}</span></button>`).join('')}
  <div class="exp">Đang dùng đáp án <b>${q.a}</b>${why(q)}${note(q)}</div></div>`).join('')
  +(r.length>E.lim?`<button class="btn" data-act="more" style="width:100%;text-align:center">Xem thêm (${r.length-E.lim} câu)</button>`:'')
  ||'<p class="lead">Không có câu nào khớp.</p>'}
if(!Q.length)$('#app').innerHTML='<div class="wrap"><p>Không tải được dữ liệu câu hỏi. Hãy để các file .js cùng thư mục với trang này.</p></div>';else home();
}
