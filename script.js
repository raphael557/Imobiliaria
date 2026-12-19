/* ===== MUDE AQUI ===== */
const NOME="Imobiliária";
const WHATS="5511967542151"; // 55 + DDD + número
const FONE="(11) 96754-2151";
const CRECI="";              // número do CRECI
const FOTO_SOBRE="";         // link da foto da página Sobre
const PLANILHA="";           // link CSV da planilha publicada
/* ===================== */

/* Imóveis de exemplo (usados enquanto não há planilha) */
const ex=(id,titulo,negocio,tipo,preco,bairro,quartos,suites,banheiros,vagas,area,condominio,iptu,novo,diferenciais,descricao)=>({id,titulo,negocio,tipo,preco,bairro,quartos,suites,banheiros,vagas,area,condominio,iptu,novo,diferenciais,descricao,fotos:"",destaque:"sim",disponivel:"sim"});
let IMOVEIS=[
 ex("1","Residência Aurora (exemplo)","Venda","Casa","1850000","Alto da Serra","4","2","5","4","380","","4800","sim","Piscina;Área gourmet;Jardim","Sala com pé-direito duplo, área gourmet e piscina voltada para o jardim."),
 ex("2","Cobertura Marfim (exemplo)","Venda","Cobertura","2400000","Centro","3","3","4","3","260","2500","8400","","Terraço;Portaria 24h;Varanda gourmet","Terraço amplo, suíte principal com closet e vista aberta da cidade."),
 ex("3","Apartamento Âmbar (exemplo)","Aluguel","Apartamento","6500","Jardins","3","1","3","2","145","1100","2600","","Varanda gourmet;Academia","Varanda gourmet, acabamentos em madeira clara e muita luz natural.")
];

/* ===== utilidades ===== */
const $=id=>document.getElementById(id);
const molde=id=>$(id).content.firstElementChild.cloneNode(true);
const sim=s=>/^s/i.test((s||"").trim());
const num=s=>parseFloat(String(s||"").replace(/[^\d,]/g,"").replace(",","."))||0;
const reais=n=>n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const preco=p=>{const n=num(p.preco);return n?reais(n)+(/alug/i.test(p.negocio)?"/mês":""):"Consulte"};
const limpo=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const info=p=>[p.bairro,p.quartos&&p.quartos+" quartos",p.area&&p.area+" m²"].filter(Boolean).join(" · ");
const wa=t=>"https://wa.me/"+WHATS+"?text="+encodeURIComponent(t);
const livres=()=>IMOVEIS.filter(p=>sim(p.disponivel));
const reduz=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const fotos=p=>(p.fotos||"").split(/[\s|;]+/).filter(Boolean).map(u=>{const m=u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/);return m?"https://drive.google.com/thumbnail?id="+m[1]+"&sz=w1200":u});

/* ===== estado ===== */
const vazio={q:"",negocio:"",tipo:"",bairro:"",quartos:"",vagas:"",min:"",max:"",ordem:""};
let F={...vazio},LISTA=[],gal={f:[],k:0,p:null};
try{LISTA=JSON.parse(localStorage.getItem("imob-lista"))||[]}catch(e){}

/* ===== páginas ===== */
const TELAS={inicio:telaInicio,imoveis:telaImoveis,imovel:telaImovel,lista:telaLista,sobre:()=>{},anuncie:()=>{},contato:()=>{}};
function render(){
 const h=location.hash.slice(1)||"inicio";
 const nome=h.startsWith("imovel-")?"imovel":TELAS[h]?h:"inicio";
 document.querySelectorAll(".pagina").forEach(s=>s.classList.toggle("ativa",s.id==="p-"+nome));
 marcar();
 TELAS[nome](h.slice(7));
 animar();
}

function listarCards(box,arr){
 box.replaceChildren();
 if(!arr.length){const p=document.createElement("p");p.textContent="Nenhum imóvel aqui no momento.";box.append(p);return}
 arr.forEach(p=>{
  const c=molde("t-card"),f=fotos(p)[0],im=c.querySelector("img");
  c.href="#imovel-"+p.id;
  c.querySelector(".tag").hidden=!sim(p.novo);
  if(f){im.src=f;c.querySelector(".sem-foto").remove()}else im.remove();
  c.querySelector(".c-titulo").textContent=p.titulo;
  c.querySelector(".c-meta").textContent=p.negocio+" · "+info(p);
  c.querySelector(".c-preco").textContent=preco(p);
  box.append(c);
 });
}

function telaInicio(){
 const L=livres(),q=r=>L.filter(p=>r.test(p.negocio)).length;
 [["n-total",L.length],["n-venda",q(/venda/i)],["n-aluguel",q(/alug/i)],["n-bairros",new Set(L.map(p=>p.bairro).filter(Boolean)).size]].forEach(([id,v])=>{
  const b=$(id),box=b.parentElement;b.dataset.cnt=v;b.textContent=reduz?v:0;box.hidden=!v;
  if(box.classList.contains("vis"))contagem(b);
 });
 listarCards($("destaques"),L.filter(p=>sim(p.destaque)).slice(0,6));
 if(!$("skyline").childElementCount)desenharSkyline();
}

/* ----- busca e filtros ----- */
function opcoes(k){
 const s=document.querySelector(`[data-f=${k}]`),v=F[k];
 s.length=1;
 [...new Set(livres().map(p=>p[k]).filter(Boolean))].sort().forEach(x=>s.add(new Option(x,x)));
 s.value=v;
}
function telaImoveis(){
 ["negocio","tipo","bairro"].forEach(opcoes);
 document.querySelectorAll("[data-f]").forEach(c=>c.value=F[c.dataset.f]);
 filtrar();
}
function filtrar(){
 const termos=limpo(F.q).split(/\s+/);
 const r=livres().filter(p=>{
  const txt=limpo([p.titulo,p.bairro,p.tipo,p.negocio,p.descricao,p.diferenciais].join(" ")),n=num(p.preco);
  return termos.every(t=>txt.includes(t))&&["negocio","tipo","bairro"].every(k=>!F[k]||p[k]===F[k])&&["quartos","vagas"].every(k=>!F[k]||num(p[k])>=F[k])&&(!F.min||n>=F.min)&&(!F.max||(n&&n<=F.max));
 });
 if(F.ordem)r.sort((a,b)=>(num(a.preco)-num(b.preco))*(F.ordem==="menor"?1:-1));
 $("total").textContent=r.length+(r.length===1?" imóvel encontrado":" imóveis encontrados");
 listarCards($("res"),r);
}

/* ----- página do imóvel e galeria ----- */
function telaImovel(id){
 const p=livres().find(x=>x.id===id);
 $("i-dados").hidden=!p;$("i-indisp").hidden=!!p;
 if(!p)return;
 const f=fotos(p);gal={f,k:0,p};
 $("grande").hidden=!f.length;$("i-vazio").hidden=!!f.length;
 if(f.length)$("grande").src=f[0];
 [$("ant"),$("prox"),$("cont")].forEach(e=>e.hidden=f.length<2);
 $("cont").textContent="1 / "+f.length;
 $("thumbs").replaceChildren(...(f.length>1?f.map((u,i)=>{const m=molde("t-mini");m.src=u;m.alt="Foto "+(i+1);m.classList.toggle("on",!i);m.onclick=()=>irFoto(i);return m}):[]));
 $("i-titulo").textContent=p.titulo;
 $("i-sub").textContent=[p.negocio,p.tipo,info(p)].filter(Boolean).join(" · ");
 $("i-info").textContent=`Suítes: ${p.suites||"-"} · Banheiros: ${p.banheiros||"-"} · Vagas: ${p.vagas||"-"}`;
 $("i-preco").textContent=preco(p);
 $("i-desc").textContent=p.descricao||"";
 const d=(p.diferenciais||"").split(";").map(s=>s.trim()).filter(Boolean);
 $("i-dif-box").hidden=!d.length;
 $("i-dif").replaceChildren(...d.map(t=>{const li=document.createElement("li");li.textContent=t;return li}));
 [["i-cond","Condomínio (mensal)",p.condominio],["i-iptu","IPTU (anual)",p.iptu]].forEach(([i,t,x])=>{$(i).hidden=!num(x);$(i).textContent=t+": "+reais(num(x))});
 $("add").dataset.x=p.id;rotular(p.id);
 $("share").textContent="Compartilhar imóvel";
 $("i-zap").href=wa("Olá! Tenho interesse no imóvel: "+p.titulo+" (cód. "+p.id+")");
}
function irFoto(i){
 const f=gal.f;if(f.length<2)return;
 gal.k=(i+f.length)%f.length;
 const g=$("grande"),u=f[gal.k];
 g.style.opacity=0;setTimeout(()=>{g.src=u;g.style.opacity=1},160);
 $("cont").textContent=(gal.k+1)+" / "+f.length;
 const ts=[...$("thumbs").children];
 ts.forEach((t,j)=>t.classList.toggle("on",j===gal.k));
 ts[gal.k].scrollIntoView({block:"nearest",inline:"center"});
 new Image().src=f[(gal.k+1)%f.length];
}
async function compartilhar(){
 try{
  if(navigator.share)await navigator.share({title:gal.p.titulo,url:location.href});
  else{await navigator.clipboard.writeText(location.href);$("share").textContent="Link copiado"}
 }catch(e){if(e.name!=="AbortError")$("share").textContent="Copie o link no navegador"}
}

/* ----- minha lista ----- */
function telaLista(){
 const sel=livres().filter(p=>LISTA.includes(p.id));
 $("lista-vazia").hidden=!!sel.length;$("l-zap").hidden=!sel.length;
 $("lista-itens").replaceChildren(...sel.map(p=>{
  const l=molde("t-linha");
  l.querySelector("a").href="#imovel-"+p.id;
  l.querySelector(".l-titulo").textContent=p.titulo;
  l.querySelector(".l-preco").textContent=preco(p);
  l.querySelector("button").dataset.x=p.id;
  return l;
 }));
 $("l-zap").href=wa("Olá! Quero saber mais sobre estes imóveis:\n\n"+sel.map((p,i)=>`${i+1}) ${p.titulo} (cód. ${p.id}) - ${preco(p)}`).join("\n")+"\n\nPodemos agendar uma visita?");
}
function marcar(){
 const s=livres().filter(p=>LISTA.includes(p.id)).length;
 $("n").textContent=s?"("+s+")":"";$("b").textContent=s||"";
}
function rotular(id){if($("add").dataset.x===id)$("add").textContent=LISTA.includes(id)?"Tirar da lista":"Adicionar à minha lista"}
function toggle(id){
 const add=!LISTA.includes(id);
 LISTA=add?[...LISTA,id]:LISTA.filter(x=>x!==id);
 try{localStorage.setItem("imob-lista",JSON.stringify(LISTA))}catch(e){}
 marcar();rotular(id);
 if($("p-lista").classList.contains("ativa"))telaLista();
 aviso(add?"Adicionado à sua lista":"Removido da sua lista");
 const m=$("mb");m.classList.remove("bump");void m.offsetWidth;m.classList.add("bump");
}
function aviso(t){
 const e=$("toast");e.textContent=t;e.classList.add("on");
 clearTimeout(aviso.t);aviso.t=setTimeout(()=>e.classList.remove("on"),1800);
}

/* ===== movimentos ===== */
function desenharSkyline(){
 const b=[[10,50,50],[66,40,75],[112,56,60],[174,44,82],[224,52,55],[282,40,70],[328,60,48]];
 let s='<path class="tr" pathLength="1" d="M0 89H400"/>';
 b.forEach(([x,w,h],i)=>{
  s+=`<path class="tr" pathLength="1" style="--d:${i*.15}s" d="M${x} 89V${89-h}H${x+w}V89"/>`;
  for(let y=89-h+8;y<80;y+=12)for(let c=x+7;c<x+w-8;c+=11)s+=`<rect class="jan" x="${c}" y="${y}" width="4" height="6" style="--d:${(1.4+Math.random()*2.4).toFixed(2)}s"/>`;
 });
 $("skyline").innerHTML=s;
}
function contagem(e){
 const n=+e.dataset.cnt;if(reduz){e.textContent=n;return}
 const t0=performance.now(),passo=t=>{const p=Math.min((t-t0)/1300,1);e.textContent=Math.round(n*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(passo)};
 requestAnimationFrame(passo);
}
const io=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(en=>{
 if(!en.isIntersecting)return;
 const e=en.target;io.unobserve(e);e.classList.add("vis");
 e.querySelectorAll("[data-cnt]").forEach(contagem);
}),{threshold:.15}):null;
function animar(){
 if(!io)return;
 document.querySelectorAll(".pagina.ativa .card,.pagina.ativa .tres>div,.pagina.ativa .nums>div,.pagina.ativa h2").forEach((e,i)=>{
  if(e.dataset.rv)return;
  e.dataset.rv=1;e.classList.add("rv");e.style.setProperty("--s",(i%3)*.1+"s");io.observe(e);
 });
}

/* ===== planilha ===== */
function csv(t){
 const r=[[""]];let q=false;
 for(let i=0;i<t.length;i++){const c=t[i],l=r[r.length-1];
  if(q){if(c!=='"')l[l.length-1]+=c;else if(t[i+1]==='"'){l[l.length-1]+=c;i++}else q=false}
  else if(c==='"')q=true;else if(c===",")l.push("");else if(c==="\n")r.push([""]);else if(c!=="\r")l[l.length-1]+=c}
 const al={codigo:"id",nome:"titulo",categoria:"tipo",aream:"area",aream2:"area"};
 const k=r.shift().map(s=>{const n=limpo(s).replace(/[^a-z0-9]/g,"");return n.startsWith("foto")?"foto":al[n]||n});
 return r.map(l=>{const o={},f=[];k.forEach((n,i)=>{const v=(l[i]||"").trim();if(n==="foto"){if(v)f.push(v)}else o[n]=v});o.fotos=f.join(" ");return o}).filter(o=>o.id);
}

/* ===== início ===== */
function pronto(){$("carregando").hidden=true;render()}
document.title=$("marca").textContent=NOME;
$("pe").textContent="© "+new Date().getFullYear()+" "+NOME+" · "+FONE+(CRECI?" · CRECI "+CRECI:"");
$("a-zap").href=wa("Olá! Quero anunciar meu imóvel.");
$("c-zap").href=wa("Olá! Gostaria de um atendimento personalizado.");
$("c-fone").textContent=FONE;$("c-fone").href="tel:+"+WHATS;
if(FOTO_SOBRE)$("sobre-foto").src=FOTO_SOBRE;else $("sobre-foto").remove();

document.querySelectorAll("[data-f]").forEach(c=>c.oninput=()=>{F[c.dataset.f]=c.value;filtrar()});
$("limpar").onclick=()=>{F={...vazio};telaImoveis()};
$("ant").onclick=()=>irFoto(gal.k-1);
$("prox").onclick=()=>irFoto(gal.k+1);
$("share").onclick=compartilhar;
let x0=0;
$("gal").ontouchstart=e=>x0=e.touches[0].clientX;
$("gal").ontouchend=e=>{const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>40)irFoto(d<0?gal.k+1:gal.k-1)};
document.body.addEventListener("click",e=>{const d=e.target.dataset;if(d&&d.x)toggle(d.x)});
$("mb").onclick=e=>{e.stopPropagation();$("nav").classList.toggle("aberto")};
document.onclick=()=>$("nav").classList.remove("aberto");
onhashchange=()=>{render();scrollTo(0,0)};

if(PLANILHA)fetch(PLANILHA).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{IMOVEIS=csv(t);pronto()}).catch(()=>{$("carregando").hidden=true;$("erro").hidden=false});
else pronto();