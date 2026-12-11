// HTML → Markdown（依長榮規則表＋12/3 補充版）。輸出後再交給 cleanMd 清理。
// 編號轉標題：一、=H1、(一)=H2、1.=H3、(1)=H4、A.／A、=H5、(A)=H6；<br> 後的行首也判斷。
(function(){
const CN='一二三四五六七八九十';
const LV=[
 [1,new RegExp('^['+CN+']+、')],
 [2,new RegExp('^[(（]['+CN+']+[)）]')],
 [3,/^\d{1,2}[.．](?!\d)/],
 [4,/^[(（]\d{1,2}[)）](?![\d\-])/],
 [6,/^[(（][A-Z][)）]/],
 [5,/^[A-Z][.、．](?![A-Za-z]\.)/]
];
function level(t,opt){
 const s=t.replace(/^[\s　]+/,'');
 for(const [n,re] of LV){const m=s.match(re);if(!m)continue;
  const rest=s.slice(m[0].length).replace(/\*\*/g,'').trim();
  if(!rest)return 0;
  if(n===4&&/^\d/.test(rest))return 0;           // (02)2501-… 電話
  if(n===1&&new RegExp('^['+CN+'百千萬]').test(rest))return 0; // 二、三百
  if(opt.longLen&&rest.length>opt.longLen)return 0;  // 長句不當標題
  return n}
 return 0}
const escText=s=>s.replace(/\\/g,'\\\\').replace(/([*_`\[\]<>])/g,'\\$1');
function inline(node,ctx){
 let out='';
 for(const n of node.childNodes){
  if(n.nodeType===3){out+=escText(n.nodeValue.replace(/[\r\n\t]+/g,' '));continue}
  if(n.nodeType!==1)continue;
  const tag=n.tagName.toLowerCase();
  if(tag==='br'){out+='\n';continue}
  if(/^(script|style|head|meta|link)$/.test(tag))continue;
  if(tag==='b'||tag==='strong'){const v=inline(n,ctx);
   if(!v.replace(/[\s　]/g,'')){out+=v.replace(/\n/g,ctx.table?'\n':'\n');continue}
   // 跨 <br> 的粗體：每一行各自加粗
   out+=v.split('\n').map(x=>{const m=x.match(/^([\s　]*)([\s\S]*?)([\s　]*)$/);return m[2]?m[1]+'**'+m[2]+'**'+m[3]:x}).join('\n');continue}
  if(tag==='i'||tag==='em'){const v=inline(n,ctx).trim();out+=v?'*'+v+'*':'';continue}
  if(tag==='a'){const v=inline(n,ctx).trim();const h=n.getAttribute('href')||'';out+=h&&!/^javascript:/i.test(h)?'['+(v||h)+']('+h.replace(/ /g,'%20').replace(/\)/g,'%29')+')':v;continue}
  if(tag==='img'){const s=n.getAttribute('src')||'';const a=(n.getAttribute('alt')||'').replace(/[\[\]]/g,'');if(s)out+='![' + a + '](' + s.replace(/ /g,'%20') + ')';continue}
  if(tag==='code'){out+='`'+n.textContent+'`';continue}
  if(tag==='sup'||tag==='sub'||tag==='u'||tag==='s'||tag==='del'){out+=inline(n,ctx);continue}
  if(isBlock(tag)&&!ctx.table){out+='\n'+inline(n,ctx)+'\n';continue}
  out+=inline(n,ctx);
 }
 return out}
const BLOCK=/^(p|div|h[1-6]|ul|ol|li|table|blockquote|pre|hr|section|article|header|footer|center|dl|dt|dd|figure)$/;
const isBlock=t=>BLOCK.test(t);
function mergeBold(root){
 // 相鄰 <b>…</b><b>…</b> 合併；<b> 內 span/font 拆掉
 root.querySelectorAll('span,font,o\\:p').forEach(e=>e.replaceWith(...e.childNodes));
 root.querySelectorAll('b,strong').forEach(b=>{let nx=b.nextSibling;
  while(nx&&nx.nodeType===1&&/^(b|strong)$/i.test(nx.tagName)){const k=nx.nextSibling;b.append(...nx.childNodes);nx.remove();nx=k}});
 root.normalize()}
function paraLines(text,opt){
 const lines=text.split('\n').map(l=>l.replace(/[ \t]+$/,'')).filter(l=>l.replace(/[\s　]|&nbsp;/g,''));
 const out=[];let buf=[];
 const flush=()=>{if(buf.length){out.push(buf.join('\n'));buf=[]}};
 for(const l of lines){const t=l.replace(/^[\s　]+/,'');const plain=t.replace(/^\*\*/,'');
  const n=opt.heading?level(plain,opt):0;
  if(n){flush();let h=t;if(/^\*\*[\s\S]*\*\*$/.test(h)&&h.indexOf('**',2)===h.length-2)h=h.slice(2,-2);out.push('#'.repeat(n)+' '+h)}
  else buf.push(t)}
 flush();return out}
function list(el,depth,opt){
 const ol=el.tagName.toLowerCase()==='ol';let i=+(el.getAttribute('start')||1);const out=[];
 for(const li of el.children){if(li.tagName.toLowerCase()!=='li')continue;
  const sub=[];const clone=li.cloneNode(true);
  clone.querySelectorAll(':scope > ul, :scope > ol').forEach(x=>{sub.push(x);x.remove()});
  const txt=inline(clone,{}).split('\n').map(s=>s.trim()).filter(Boolean).join('\n'+'  '.repeat(depth)+(ol?'   ':'  '));
  const mark=ol?(i++)+'. ':'* ';
  out.push('  '.repeat(depth)+mark+txt);
  for(const s of li.querySelectorAll(':scope > ul, :scope > ol'))out.push(list(s,depth+1,opt));
 }
 return out.join('\n')}
function table(el){
 const rows=[...el.querySelectorAll('tr')].filter(r=>r.closest('table')===el);
 if(!rows.length)return '';
 const cell=c=>inline(c,{table:true}).split('\n').map(s=>s.trim()).filter(Boolean).join('<br />').replace(/\|/g,'\\|')||' ';
 const M=rows.map(r=>[...r.children].filter(c=>/^(td|th)$/i.test(c.tagName)).flatMap(c=>{const v=cell(c);const n=+(c.getAttribute('colspan')||1);return [v,...Array(n-1).fill(' ')]}));
 const w=Math.max(...M.map(r=>r.length));M.forEach(r=>{while(r.length<w)r.push(' ')});
 const line=r=>'| '+r.join(' | ')+' |';
 return [line(M[0]),'|'+' --- |'.repeat(w),...M.slice(1).map(line)].join('\n')}
function block(el,opt,out){
 for(const n of el.childNodes){
  if(n.nodeType===3){if(n.nodeValue.trim())out.push(...paraLines(inline({childNodes:[n]},{}),opt));continue}
  if(n.nodeType!==1)continue;
  const tag=n.tagName.toLowerCase();
  if(/^(script|style|head|meta|link|title)$/.test(tag))continue;
  if(/^h[1-6]$/.test(tag)){const v=inline(n,{}).replace(/\n+/g,' ').trim().replace(/^\*\*([\s\S]*)\*\*$/,'$1');if(v)out.push('#'.repeat(+tag[1])+' '+v);continue}
  if(tag==='ul'||tag==='ol'){out.push(list(n,0,opt));continue}
  if(tag==='table'){out.push(table(n));continue}
  if(tag==='hr'){out.push('---');continue}
  if(tag==='pre'){out.push('```\n'+n.textContent.replace(/\n$/,'')+'\n```');continue}
  if(tag==='blockquote'){const o=[];block(n,opt,o);out.push(o.join('\n\n').split('\n').map(l=>'> '+l).join('\n'));continue}
  if([...n.querySelectorAll('*')].some(c=>isBlock(c.tagName.toLowerCase()))&&!/^(p|li)$/.test(tag)){
   // 容器：逐段處理，連續的行內內容視為一段
   let run=document.createElement('div');const fl=()=>{if(run.childNodes.length){out.push(...paraLines(inline(run,{}),opt));run=document.createElement('div')}};
   for(const c of [...n.childNodes]){if(c.nodeType===1&&isBlock(c.tagName.toLowerCase())){fl();const w=document.createElement('div');w.append(c.cloneNode(true));block(w,opt,out)}else run.append(c.cloneNode(true))}
   fl();continue}
  if(isBlock(tag)){out.push(...paraLines(inline(n,{}),opt));continue}
  out.push(...paraLines(inline({childNodes:[n]},{}),opt));
 }}
window.html2md=function(html,opt){
 opt=Object.assign({heading:true,longLen:0},opt||{});
 const doc=new DOMParser().parseFromString(html,'text/html');
 const root=doc.body;mergeBold(root);
 // 連續的行內節點包成一段
 const out=[];block(root,opt,out);
 return out.filter(s=>s.trim()).join('\n\n')+'\n'};
window.looksLikeHtml=s=>/<\/?(p|div|br|b|strong|span|table|tr|td|ul|ol|li|h[1-6]|img|a|font)\b[^>]*>/i.test(s)&&(s.match(/<[a-z]/gi)||[]).length>=2;
})();
