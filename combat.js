// Types de cartes, défis et combats
const PUISS=[10,20,35,50,70,100];
const carteBase=carte;
carte=(c,extra)=>{const h=carteBase(c,extra);if(!c.kind)return h;
 return h.replace(/<\/div>$/,`<span class="stat">${c.kind=='unit'?'⚔ '+(c.puissance??PUISS[c.rarity-1]):'✦ ×'+(c.mult??1)}</span></div>`)};
{const css=document.createElement('style');css.textContent=`.card{position:relative}.stat{position:absolute;top:4px;right:4px;z-index:2;background:#000c;color:#fff;font:800 13px sans-serif;padding:3px 8px;border-radius:99px}`;document.head.append(css)}

// champs du formulaire de carte
function combatChamps(){const n=id=>$(id).value===''?null:Number($(id).value);return{kind:$('k').value,puissance:n('pw'),mult:n('mu')}}
const cartesAvant=pages.Cartes;
pages.Cartes=async s=>{
 await cartesAvant(s);const e=liste.find(x=>x.id==edit);
 s.querySelector('#d').insertAdjacentHTML('beforebegin',`<select id="k"><option value="event">Événement</option><option value="unit">Unité</option></select><input id="pw" type="number" step="1" placeholder="Puissance (vide = selon la rareté)"><input id="mu" type="number" step="0.1" min="-10" max="10" placeholder="Multiplicateur (vide = 1)">`);
 const k=s.querySelector('#k'),pw=s.querySelector('#pw'),mu=s.querySelector('#mu');
 if(e){k.value=e.kind;pw.value=e.puissance??'';mu.value=e.mult??''}
 (k.onchange=()=>{pw.hidden=k.value!='unit';mu.hidden=k.value!='event'})();
};

const duree=x=>`${Math.floor(x/3600)} h ${Math.ceil(x%3600/60)} min`;
const vignettes=(s,html)=>{s.insertAdjacentHTML('beforeend',`<div class="grid">${html}</div>`);voir.disconnect();s.querySelectorAll('img[data-id]').forEach(x=>voir.observe(x))};
const vue=(c,extra='')=>carte({...c,img:c.has_img?VIDE:null},extra).replace('<img ',`<img data-id="${c.id}" data-v="${c.v}" `);

// Joueurs (vue joueur) : défier
const joueursAdmin=pages.Joueurs;
pages.Joueurs=async s=>{
 if(me.admin)return joueursAdmin(s);
 const e=await ok(db.rpc('duel_etat'));vuDuel=empreinte(e);
 const occupe=['attente','admin','combat'].includes(e.duel?.statut);
 s.innerHTML=`<p>${occupe?`Défis bloqués : ${esc(e.duel.na)} contre ${esc(e.duel.nb)} est en cours.`:e.reste?'Arène fermée encore '+duree(e.reste):e.pret?'Choisis ton adversaire.':'Pour défier : 10 cartes, 1 Épique ou mieux et 3 unités.'}</p>`+(e.joueurs.map(j=>`<div class="row"><b>${esc(j.pseudo)}</b> ${j.pret?'':'(pas encore prêt)'}<br><button data-j="${j.id}" ${occupe||e.reste||!e.pret||!j.pret?'disabled style="opacity:.4"':''}>Défier</button></div>`).join('')||'<p>Aucun autre joueur.</p>');
 s.querySelectorAll('[data-j]').forEach(b=>b.onclick=async()=>{const x=await ok(db.rpc('duel_etat'));
  if(['attente','admin','combat'].includes(x.duel?.statut)){toast('Un défi est déjà lancé');return show()}
  const mise=await choisirMise();if(!mise)return;
  await ok(db.rpc('duel_defier',{cible:b.dataset.j,mise}));toast('Défi lancé !');show('Combat')});
};

// Combat
let vuDuel='';
const empreinte=e=>JSON.stringify([e.duel,e.reste>0,e.delai]);
pages.Combat=async s=>{
 const e=await ok(db.rpc('duel_etat')),d=e.duel;vuDuel=empreinte(e);
 const nom=c=>esc(c=='a'?d.na:d.nb);
 s.innerHTML=`<p>${e.reste?'Prochain combat possible dans '+duree(e.reste):'L’arène est ouverte.'}</p>`;
 const bouton=(texte,f,a)=>{const b=document.createElement('button');b.textContent=texte;b.onclick=async()=>{b.disabled=true;try{await ok(db.rpc(f,a))}finally{show()}};s.append(b)};
 if(d){
  const titre={attente:`En attente de la réponse de ${d.nb}`,admin:'En attente d’un admin',combat:`Manche ${d.manche} / 3`,fini:`Victoire de ${d.gagnant}`}[d.statut];
  s.insertAdjacentHTML('beforeend',`<div class="row"><b>${esc(d.na)} ⚔ ${esc(d.nb)}</b><br>${esc(titre)}${d.score?`<br>Score : ${d.score.a} – ${d.score.b}`:''}${d.prise?`<br>Carte perdue : <b>${esc(d.prise)}</b>`:''}</div>`);
  if(d.misea){const z=document.createElement('div');
   z.innerHTML=`<h3>Cartes mises en jeu</h3><div class="face2"><div><h3>${esc(d.na)}</h3><div class="grid">${vue(d.misea)}</div></div><b>VS</b><div><h3>${esc(d.nb)}</h3><div class="grid">${d.miseb?vue(d.miseb):'<p>Pas encore choisie</p>'}</div></div></div>`;
   s.append(z);voir.disconnect();z.querySelectorAll('img[data-id]').forEach(x=>voir.observe(x))}
  if(d.statut=='attente'&&d.cote=='b'){const acc=document.createElement('button');acc.textContent='Choisir ma mise et accepter';s.append(acc);
   acc.onclick=async()=>{const mise=await choisirMise();if(!mise)return;try{await ok(db.rpc('duel_repondre',{d:d.id,ok:true,mise}))}finally{show()}};bouton('Refuser','duel_repondre',{d:d.id,ok:false})}
  if(d.statut=='admin'&&me.admin)bouton('C’est la bagarre !','duel_arbitrer',{d:d.id});
  if((me.admin&&d.statut!='fini')||(d.cote&&['attente','admin'].includes(d.statut)))bouton('Annuler le duel','duel_annuler',{d:d.id});
  (d.hist||[]).map((h,i)=>`<div class="row"><b>Manche ${i+1} : ${nom(h.g)}</b>${['a','b'].map(c=>`<br>${nom(c)} : ${esc(h[c].nom)} (${h[c].total})${h[c].bonus?`<br><small>✦ ${esc(h[c].bonus)}</small>`:''}`).join('')}</div>`).reverse().forEach(x=>s.insertAdjacentHTML('beforeend',x));
  if(d.statut=='combat'&&d.cote){
   const P=c=>c.puissance??PUISS[c.rarity-1],moi=P(d.champ),lui=P(d.adv),r=v=>Math.round(v*10)/10;
   const zone=document.createElement('div');
   zone.innerHTML=`<div class="face2"><div><h3>TON UNITÉ</h3><div class="grid">${vue(d.champ)}</div><div class="force">⚔ ${moi}</div></div><b>VS</b><div><h3>ADVERSAIRE</h3><div class="grid">${vue(d.adv)}</div><div class="force">⚔ ${lui}</div></div></div><h3>${d.joue?'✔ Carte jouée. En attente de l’adversaire…':'À toi : joue 1 de ces 3 cartes'}</h3>`;
   if(!d.joue)zone.insertAdjacentHTML('beforeend',(d.main||[]).map(c=>{const m=c.mult??1;
    const effet=c.kind=='unit'?`<b>⚔ Nouvelle unité</b><br>Elle remplace la tienne : puissance <b>${P(c)}</b> au lieu de ${moi}.`
     :`<b>✦ Événement ×${m}</b><br>Pile ou face :<br>• ton unité : ${moi} → <b>${r(moi*m)}</b><br>• ou l’adverse : ${lui} → <b>${r(lui*m)}</b>`;
    return `<div class="row choix"><div class="grid">${vue(c)}</div><div><p>${effet}</p><button data-x="${c.inv}">Jouer cette carte</button></div></div>`}).join(''));
   s.querySelector('.row').after(zone);
   zone.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{zone.querySelectorAll('[data-x]').forEach(x=>x.disabled=true);try{await ok(db.rpc('duel_jouer',{d:d.id,x:+b.dataset.x}))}finally{show()}});
   voir.disconnect();s.querySelectorAll('img[data-id]').forEach(x=>voir.observe(x));
  }
  if(!d.cote){
   s.insertAdjacentHTML('afterbegin','<div class="row"><b>👁 Mode spectateur</b><br>Tu regardes le duel en direct.</div>');
   if(d.statut=='combat'&&d.champa){
    const z=document.createElement('div'),camp=c=>{const k=d['champ'+c];return `<div><h3>${nom(c)}</h3><div class="grid">${vue(k)}</div><div class="force">⚔ ${k.puissance??PUISS[k.rarity-1]}</div><p>${d['joue'+c]?'✔ Carte jouée':'⏳ Réfléchit…'}</p></div>`};
    z.innerHTML=`<div class="face2">${camp('a')}<b>VS</b>${camp('b')}</div>`;
    s.querySelectorAll('.row')[1].after(z);voir.disconnect();s.querySelectorAll('img[data-id]').forEach(x=>voir.observe(x));
   }
  }
  reveler(d);
 }else s.insertAdjacentHTML('beforeend','<p>Aucun combat pour le moment. Lance un défi depuis l’onglet Joueurs.</p>');
 if(me.admin){
  s.insertAdjacentHTML('beforeend',`<p>Délai entre deux combats, en heures (pour tous)</p><input id="delai" type="number" min="0" step="0.5" value="${e.delai}"><button id="okd">Enregistrer</button>`);
  s.querySelector('#okd').onclick=async()=>{const v=Number(s.querySelector('#delai').value);if(!(v>=0))return toast('Délai invalide');await ok(db.from('config').update({delai:v}).eq('id',1));toast('Délai enregistré');show()};
 }
};
// actualisation automatique de l'écran de combat
setInterval(async()=>{
 if(!['Combat','Joueurs'].includes(tab)||(tab=='Joueurs'&&me?.admin)||!me||document.hidden||document.querySelector('#v3,#res'))return;
 const {data}=await db.rpc('duel_etat');
 if(data&&['Combat','Joueurs'].includes(tab)&&empreinte(data)!=vuDuel){vuDuel=empreinte(data);show()}
},1000);

// Écrans de résultat (chaque manche, puis le duel), vus une seule fois par appareil
function ecran(html){return new Promise(fini=>{
 const o=document.createElement('div');o.id='res';o.innerHTML=html+'<button>Continuer</button>';
 o.querySelector('button').onclick=()=>{o.remove();fini()};document.body.append(o);
})}
let enCours=false;
async function reveler(d){
 if(enCours||!d.hist?.length)return;
 const cle=`duel-${me.id}-${d.id}`;let vu={n:0,fin:false};
 try{vu=JSON.parse(localStorage.getItem(cle))||vu}catch{}
 const garder=()=>{try{localStorage.setItem(cle,JSON.stringify(vu))}catch{}};
 enCours=true;
 const nom=c=>esc(c=='a'?d.na:d.nb),score={a:0,b:0};
 for(const [i,h] of d.hist.entries()){
  score[h.g]++;if(i<vu.n)continue;
  const camp=c=>`<div class="camp ${c} ${h.g==c?'gagne':'perd'}"><small>${nom(c)}</small><b>${esc(h[c].nom)}</b><div class="force">${h[c].total}</div>${h[c].bonus?`<small>✦ ${esc(h[c].bonus)}</small>`:''}</div>`;
  const verdict=!d.cote?nom(h.g)+' remporte la manche':h.g==d.cote?'MANCHE GAGNÉE':'MANCHE PERDUE';
  if(h.det)await manche(d,h,i,{...score});
  else await ecran(`<p>Manche ${i+1} / 3</p>${camp('a')}<p>VS</p>${camp('b')}<h2 class="${d.cote&&h.g!=d.cote?'rouge':'vert'}">${verdict}</h2><p>Score : ${nom('a')} ${score.a} – ${score.b} ${nom('b')}</p>`);
  vu.n=i+1;garder();
 }
 if(d.statut=='fini'&&!vu.fin){
  const gagne=d.cote&&(d.cote=='a'?d.na:d.nb)==d.gagnant;
  await ecran(`<div class="trophee">${!d.cote||gagne?'🏆':'💀'}</div><h1 class="${d.cote&&!gagne?'rouge':'vert'}">${!d.cote?esc(d.gagnant)+' gagne le duel':gagne?'VICTOIRE !':'DÉFAITE'}</h1><p>Score final : ${d.score.a} – ${d.score.b}</p>${d.prise?`<p>${!d.cote?'Carte transférée':gagne?'Tu remportes la carte':'Tu perds la carte'} :<br><b>${esc(d.prise)}</b></p>`:''}`);
  vu.fin=true;garder();
 }
 enCours=false;
}
{const css=document.createElement('style');css.textContent=`
.face2{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;text-align:center}.face2>div{min-width:0}.face2 .grid,.choix .grid{grid-template-columns:100%}.face2 h3{font-size:14px;margin:8px 0}
.force{font-size:30px;font-weight:800;margin:4px}
.choix{display:grid;grid-template-columns:42% 1fr;gap:10px;align-items:center}.choix p{margin:0 0 6px}.choix button{width:100%}
#res{position:fixed;inset:0;z-index:25;overflow:auto;background:#050c0e;color:#fff;text-align:center;padding:24px 16px;display:flex;flex-direction:column;align-items:center}
#res>:first-child{margin-top:auto}#res>:last-child{margin-bottom:auto;flex:none}#res p{margin:8px}
#res .camp{width:min(100%,340px);box-sizing:border-box;padding:10px;border-radius:14px;border:3px solid #567;display:flex;flex-direction:column;flex:none;animation:g .5s backwards}
#res .camp.b{animation-name:dr;animation-delay:.25s}#res .gagne{border-color:#4ade80;box-shadow:0 0 24px #4ade8099}#res .perd{opacity:.65}
#res h2,#res h1{animation:tampon .5s .9s cubic-bezier(.2,1.8,.4,1) backwards}
#res .vert{color:#4ade80}#res .rouge{color:#ff6b6b}.trophee{font-size:90px;animation:tampon .7s cubic-bezier(.2,1.8,.4,1)}
@keyframes g{from{opacity:0;transform:translateX(-100vw)}}@keyframes dr{from{opacity:0;transform:translateX(100vw)}}@keyframes tampon{from{opacity:0;transform:scale(3)}}`;
document.head.append(css)}

// Choix de la carte mise en jeu
async function choisirMise(){
 const cartes=(await ok(db.rpc('galerie'))).filter(c=>c.dispo>0&&c.rarity>=4);
 return new Promise(fini=>{
  const o=document.createElement('div');o.id='res';
  o.innerHTML=`<h2>Quelle carte mets-tu en jeu ?</h2><p>Épique ou mieux. Si tu perds, ton adversaire la gagne.</p>${cartes.length?'':'<p>Tu n’as aucune carte Épique ou mieux disponible.</p>'}<button id="non">Annuler</button><div class="grid">${cartes.map(c=>vue(c,`<button data-c="${c.id}">Miser</button>`)).join('')}</div>`;
  const clore=v=>{o.remove();fini(v)};
  o.querySelector('#non').onclick=()=>clore(null);
  o.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>clore(+b.dataset.c));
  document.body.append(o);o.querySelectorAll('img[data-id]').forEach(x=>voir.observe(x));
 });
}
{const css=document.createElement('style');css.textContent=`#res .grid{width:100%;max-width:600px;flex:none}#res>button{flex:none}#v3{z-index:40!important}`;document.head.append(css)}
