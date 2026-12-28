// Inventaire d'un joueur, vu et modifié par l'admin
let vu=null, aAjouter=null;
const listeJoueurs=pages.Joueurs;
pages.Joueurs=async s=>{
 if(!vu){
  await listeJoueurs(s);
  s.querySelectorAll('input[id^="j"]').forEach(x=>{
   const b=document.createElement('button');b.textContent='Voir l’inventaire';
   b.onclick=()=>{vu=x.id.slice(1);show()};x.parentElement.append(b)});
  return;
 }
 const id=vu;
 const joueur=await ok(db.from('profiles').select('pseudo').eq('id',id).single());
 const cartes=await ok(db.from('cards').select('id,name,rarity,descr,v,has_img,kind,puissance,mult').order('rarity').order('name'));
 const nb={};
 for(let d=0;;d+=1000){const p=await ok(db.from('inv').select('card').eq('owner',id).order('id').range(d,d+999));p.forEach(v=>nb[v.card]=(nb[v.card]||0)+1);if(p.length<1000)break}
 const siennes=cartes.filter(c=>nb[c.id]);
 s.innerHTML=`<button id="retour">← Retour aux joueurs</button><h2>${esc(joueur.pseudo)} : ${Object.values(nb).reduce((a,b)=>a+b,0)} cartes</h2><div class="row"><select id="ajout">${cartes.map(c=>`<option value="${c.id}" ${c.id==aAjouter?'selected':''}>${esc(c.name)} (${R[c.rarity-1][0]})</option>`).join('')}</select><label>Quantité (1 à 100)<input id="qte" type="number" inputmode="numeric" min="1" max="100" value="1"></label>${[1,5,10].map(n=>`<button data-q="${n}">×${n}</button>`).join('')}<button id="donner">Ajouter</button></div><div class="grid">${siennes.map(c=>carte({...c,img:c.has_img?VIDE:null},`<p>×${nb[c.id]}</p><button data-retirer="${c.id}">Retirer 1</button>`).replace('<img ',`<img data-id="${c.id}" data-v="${c.v}" `)).join('')||'Aucune carte.'}</div>`;
 s.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>s.querySelector('#qte').value=b.dataset.q);
 const agir=async(f,c,msg,plus)=>{await ok(db.rpc(f,{p:id,c,...plus}));toast(msg);show()};
 s.querySelector('#retour').onclick=()=>{vu=null;show()};
 s.querySelector('#donner').onclick=()=>{aAjouter=+s.querySelector('#ajout').value;const q=Number(s.querySelector('#qte').value);if(!Number.isInteger(q)||q<1||q>100)return toast('Quantité entre 1 et 100');if(aAjouter)agir('ajouter_carte',aAjouter,q+' carte(s) ajoutée(s)',{q})};
 s.querySelectorAll('[data-retirer]').forEach(b=>b.onclick=()=>{b.disabled=true;agir('retirer_carte',+b.dataset.retirer,'Carte retirée')});
 trieur(s);
 voir.disconnect();s.querySelectorAll('img[data-id]').forEach(x=>voir.observe(x));
};

// Vider sa propre galerie (onglet Réglages, réservé à l'admin)
const reglages=pages.Réglages;
pages.Réglages=async s=>{
 await reglages(s);
 const b=document.createElement('button');b.textContent='Vider ma galerie';b.style.background='#a32d2d';
 b.onclick=async()=>{
  if(!confirm('Supprimer définitivement TOUTES les cartes de ta galerie ?'))return;
  await ok(db.rpc('vider_ma_galerie'));toast('Ta galerie est vide');show();
 };
 s.append(b);
};

// Statistiques de la galerie
const galerie=pages.Galerie;
pages.Galerie=async s=>{
 let [,toutes,trouvees]=await Promise.all([galerie(s),ok(db.from('cards').select('id,rarity')),ok(db.from('decouvertes').select('card').eq('player',me.id))]);
 const miennes=[...s.querySelectorAll('.grid .card')].map(c=>({r:+c.dataset.r,n:parseInt(([...c.querySelectorAll('p')].find(p=>p.textContent.startsWith('×'))?.textContent||'×0').slice(1))}));
 // la stat Prismatique reste cachée tant que le joueur n'en a jamais obtenu
 const secret=!miennes.some(x=>x.r==6)&&!trouvees.some(d=>toutes.some(c=>c.id==d.card&&c.rarity==6));
 if(secret)toutes=toutes.filter(c=>c.rarity!=6);
 s.querySelector('select').insertAdjacentHTML('beforebegin',`<div class="row"><b>Collection : ${miennes.length} / ${toutes.length} cartes différentes</b>${R.map((r,i)=>{
  if(i==5&&secret)return '';
  const m=miennes.filter(x=>x.r==i+1);
  return `<div style="display:flex;justify-content:space-between;gap:8px;border-left:6px solid ${r[1]};padding-left:8px;margin-top:6px"><span>${r[0]}</span><span><b>${m.length} / ${toutes.filter(x=>x.rarity==i+1).length}</b> · ${m.reduce((a,x)=>a+x.n,0)} ex.</span></div>`}).join('')}</div>`);
};

// L'admin choisit combien de boosters se donner
const reglagesAvant=pages.Réglages;
pages.Réglages=async s=>{
 await reglagesAvant(s);
 const ancien=[...s.querySelectorAll('button')].find(b=>b.textContent=='Me donner 1 booster');
 const d=document.createElement('div');
 d.innerHTML=`<p>Tu as ${me.boosters} booster(s)</p><label>Boosters à me donner<input type="number" inputmode="numeric" min="1" max="1000" value="10"></label><button>Me les donner</button>`;
 d.querySelector('button').onclick=async e=>{
  const n=Number(d.querySelector('input').value);
  if(!Number.isInteger(n)||n<1||n>1000)return toast('Entre 1 et 1000');
  e.target.disabled=true;
  await ok(db.rpc('give',{p:me.id,n}));toast(n+' booster(s) ajouté(s)');show();
 };
 ancien.parentElement.replaceWith(d);
};
