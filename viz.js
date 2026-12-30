// Diagram renderer for study cards. window.VIZ = {cardId: {key, v}}; v.type picks a renderer below.
// Every label carries class "lb" so "Che nhãn" can blank it for self-testing, and data-i with the text shown when tapped.
{
const e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tone=t=>['red','blue','green','amber','violet'].includes(t)?' t-'+t:'';
const node=(n,i,c='')=>`<button type="button" class="nd lb ${c}${tone(n.tone)}" data-i="${e(n.i||'')}">${i!=null?`<i>${i}</i>`:''}<span><b>${e(n.t)}</b>${n.s?`<small>${e(n.s)}</small>`:''}</span></button>`;
const R={
  // ordered process
  flow:v=>`<div class="v-flow">${v.nodes.map((n,i)=>node(n,i+1)).join('<span class="ar" aria-hidden="true"></span>')}</div>`,
  // repeating process, laid out on a ring
  cycle:v=>{const n=v.nodes.length;return`<div class="v-cycle" style="--n:${n}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="50" cy="50" rx="33" ry="37"/></svg><div class="mid">${e(v.mid||'')}</div>${v.nodes.map((x,i)=>{const a=2*Math.PI*i/n-Math.PI/2;return`<div class="at" style="left:${50+33*Math.cos(a)}%;top:${50+37*Math.sin(a)}%">${node(x,i+1)}</div>`}).join('')}</div>`},
  // nested or stacked layers, outermost first
  layers:v=>`<div class="v-layers">${v.nodes.map((n,i)=>`<div style="--i:${i};--m:${v.nodes.length}">${node(n)}</div>`).join('')}</div>`,
  // classification
  tree:v=>`<div class="v-tree"><div class="root">${node(v.root)}</div><div class="brs">${v.nodes.map(b=>`<div class="br">${node(b)}${(b.kids||[]).map(k=>node(k,null,'kid')).join('')}</div>`).join('')}</div></div>`,
  // two or three things side by side; rows share a label
  versus:v=>`<div class="v-vs" style="--c:${v.cols.length}">${v.cols.map(c=>`<div class="hd${tone(c.tone)}"><b>${e(c.t)}</b>${c.s?`<small>${e(c.s)}</small>`:''}</div>`).join('')}${v.rows.map(r=>`<div class="rl">${e(r.t)}</div>${r.c.map((x,i)=>`<div class="cell lb${tone(v.cols[i].tone)}" tabindex="0" role="button">${e(x)}</div>`).join('')}`).join('')}</div>`,
  // number line with named zones
  scale:v=>{const p=x=>(x-v.min)/(v.max-v.min)*100;return`<div class="v-scale"><div class="track">${v.zones.map(z=>`<button type="button" class="zn lb${tone(z.tone)}" style="width:${p(z.to)-p(z.from)}%" data-i="${e(z.i||z.t)}"><span>${e(z.t)}</span></button>`).join('')}</div><div class="tks">${(v.ticks||[]).map(t=>`<span style="left:${p(t)}%">${String(t).replace('.',',')}</span>`).join('')}</div><p class="un">${e(v.unit||'')}</p>${(v.marks||[]).length?`<div class="mks">${v.marks.map(m=>`<div class="${tone(m.tone)}"><b>${String(m.at).replace('.',',')}</b> ${e(m.t)}</div>`).join('')}</div>`:''}</div>`},
  // proportional quantities
  bars:v=>{const m=Math.max(...v.nodes.map(n=>n.n));return`<div class="v-bars">${v.nodes.map(n=>`<div class="bl">${e(n.t)}</div><div class="bt"><i class="${tone(n.tone)}" style="width:${n.n/m*100}%"></i></div><b class="lb">${e(n.show??n.n)}</b>`).join('')}${v.unit?`<p class="un">${e(v.unit)}</p>`:''}</div>`},
  // many small counted dots, for "x of y"
  dots:v=>`<div class="v-dots">${v.nodes.map(n=>`<div><div class="ds" style="--w:${n.w||10}">${Array.from({length:n.of},(_,i)=>`<i class="${i<n.n?'on'+tone(n.tone||'red'):''}"></i>`).join('')}</div><p class="lb"><b>${e(n.show??n.n+'/'+n.of)}</b> ${e(n.t)}</p></div>`).join('')}</div>`,
  // drawn scene
  svg:v=>`<div class="v-svg">${v.svg}</div>`
};
window.vizHTML=v=>v&&R[v.type]?`<figure class="viz" data-type="${v.type}">${R[v.type](v)}<figcaption>${v.cap?e(v.cap):''}</figcaption></figure>`:'';
// Fallback when a card has no drawn diagram
window.vizAuto=c=>c.steps?{type:'flow',nodes:c.steps.map(t=>({t}))}:c.table&&c.table.head.length<=4?{type:'versus',cols:c.table.head.slice(1).map((t,i)=>({t,tone:['red','blue','green'][i]})),rows:c.table.rows.map(r=>({t:r[0],c:r.slice(1)}))}:null;
// Tap a part to read about it; while labels are covered, the first tap uncovers it
window.vizBind=root=>root.addEventListener('click',ev=>{const l=ev.target.closest('.lb'),f=l&&l.closest('.viz');if(!f)return;
  if(f.classList.contains('hide')&&!l.classList.contains('show')){l.classList.add('show');return}
  const i=l.dataset.i;if(!i)return;f.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));l.classList.add('sel');f.querySelector('figcaption').textContent=i});
}
