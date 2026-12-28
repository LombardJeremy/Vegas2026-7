// Types de cartes, défis et combats
const PUISS=[10,20,35,50,70,100];
const carteBase=carte;
carte=(c,extra)=>{const h=carteBase(c,extra);if(!c.kind)return h;
 return h.replace(/<\/div>$/,`<span class="stat">${c.kind=='unit'?'⚔ '+(c.puissance??PUISS[c.rarity-1]):'✦ ×'+(c.mult??1.5)}</span></div>`)};
{const css=document.createElement('style');css.textContent=`.card{position:relative}.stat{position:absolute;top:4px;right:4px;z-index:2;background:#000c;color:#fff;font:800 13px sans-serif;padding:3px 8px;border-radius:99px}`;document.head.append(css)}

// champs du formulaire de carte
function combatChamps(){const n=id=>$(id).value===''?null:Number($(id).value);return{kind:$('k').value,puissance:n('pw'),mult:n('mu')}}
const cartesAvant=pages.Cartes;
pages.Cartes=async s=>{
 await cartesAvant(s);const e=liste.find(x=>x.id==edit);
 s.querySelector('#d').insertAdjacentHTML('beforebegin',`<select id="k"><option value="unit">Unité</option><option value="event">Événement</option></select><input id="pw" type="number" step="1" placeholder="Puissance (vide = selon la rareté)"><input id="mu" type="number" step="0.1" min="-10" max="10" placeholder="Multiplicateur (vide = 1,5)">`);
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
 const e=await ok(db.rpc('duel_etat'));
 const occupe=['attente','admin','combat'].includes(e.duel?.statut);
 s.innerHTML=`<p>${occupe?'Un duel est déjà en cours.':e.reste?'Arène fermée encore '+duree(e.reste):e.pret?'Choisis ton adversaire.':'Pour défier : 10 cartes, 1 Épique ou mieux et 3 unités.'}</p>`+(e.joueurs.map(j=>`<div class="row"><b>${esc(j.pseudo)}</b> ${j.pret?'':'(pas encore prêt)'}<br><button data-j="${j.id}" ${occupe||e.reste||!e.pret||!j.pret?'disabled style="opacity:.4"':''}>Défier</button></div>`).join('')||'<p>Aucun autre joueur.</p>');
 s.querySelectorAll('[data-j]').forEach(b=>b.onclick=async()=>{await ok(db.rpc('duel_defier',{cible:b.dataset.j}));toast('Défi lancé !');show('Combat')});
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
  if(d.statut=='attente'&&d.cote=='b'){bouton('Accepter le défi','duel_repondre',{d:d.id,ok:true});bouton('Refuser','duel_repondre',{d:d.id,ok:false})}
  if(d.statut=='admin'&&me.admin)bouton('C’est la bagarre !','duel_arbitrer',{d:d.id});
  if((me.admin&&d.statut!='fini')||(d.cote&&['attente','admin'].includes(d.statut)))bouton('Annuler le duel','duel_annuler',{d:d.id});
  (d.hist||[]).map((h,i)=>`<div class="row"><b>Manche ${i+1} : ${nom(h.g)}</b>${['a','b'].map(c=>`<br>${nom(c)} : ${esc(h[c].nom)} (${h[c].total})${h[c].bonus?`<br><small>✦ ${esc(h[c].bonus)}</small>`:''}`).join('')}</div>`).reverse().forEach(x=>s.insertAdjacentHTML('beforeend',x));
  if(d.statut=='combat'&&d.cote){
   const zone=document.createElement('div');
   zone.innerHTML='<p><b>Ton champion et celui de l’adversaire</b></p>';
   vignettes(zone,vue(d.champ,'<p>Toi</p>')+vue(d.adv,'<p>Adversaire</p>'));
   zone.insertAdjacentHTML('beforeend',`<p><b>${d.joue?'Carte jouée, on attend l’adversaire…':'Choisis 1 carte : une unité remplace ton champion, un événement frappe au hasard (50/50).'}</b></p>`);
   if(!d.joue){
    const g=document.createElement('div');g.className='grid';
    g.innerHTML=(d.main||[]).map(c=>vue(c,`<button data-x="${c.inv}">Jouer</button>`)).join('');
    zone.append(g);
    g.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await ok(db.rpc('duel_jouer',{d:d.id,x:+b.dataset.x}))}finally{show()}});
   }
   s.querySelector('.row').after(zone);
   s.querySelectorAll('img[data-id]').forEach(x=>voir.observe(x));
  }
 }else s.insertAdjacentHTML('beforeend','<p>Aucun combat pour le moment. Lance un défi depuis l’onglet Joueurs.</p>');
 if(me.admin){
  s.insertAdjacentHTML('beforeend',`<p>Délai entre deux combats, en heures (pour tous)</p><input id="delai" type="number" min="0" step="0.5" value="${e.delai}"><button id="okd">Enregistrer</button>`);
  s.querySelector('#okd').onclick=async()=>{const v=Number(s.querySelector('#delai').value);if(!(v>=0))return toast('Délai invalide');await ok(db.from('config').update({delai:v}).eq('id',1));toast('Délai enregistré');show()};
 }
};
// actualisation automatique de l'écran de combat
setInterval(async()=>{
 if(tab!='Combat'||!me||document.hidden||document.querySelector('#v3'))return;
 const {data}=await db.rpc('duel_etat');
 if(data&&tab=='Combat'&&empreinte(data)!=vuDuel){vuDuel=empreinte(data);show()}
},4000);
