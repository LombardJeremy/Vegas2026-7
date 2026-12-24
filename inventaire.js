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
 const cartes=await ok(db.from('cards').select('id,name,rarity,descr,v,has_img').order('rarity').order('name'));
 const nb={};
 for(let d=0;;d+=1000){const p=await ok(db.from('inv').select('card').eq('owner',id).order('id').range(d,d+999));p.forEach(v=>nb[v.card]=(nb[v.card]||0)+1);if(p.length<1000)break}
 const siennes=cartes.filter(c=>nb[c.id]);
 s.innerHTML=`<button id="retour">← Retour aux joueurs</button><h2>${esc(joueur.pseudo)} : ${Object.values(nb).reduce((a,b)=>a+b,0)} cartes</h2><div class="row"><select id="ajout">${cartes.map(c=>`<option value="${c.id}" ${c.id==aAjouter?'selected':''}>${esc(c.name)} (${R[c.rarity-1][0]})</option>`).join('')}</select><button id="donner">Ajouter cette carte</button></div><div class="grid">${siennes.map(c=>carte({...c,img:c.has_img?VIDE:null},`<p>×${nb[c.id]}</p><button data-retirer="${c.id}">Retirer 1</button>`).replace('<img ',`<img data-id="${c.id}" data-v="${c.v}" `)).join('')||'Aucune carte.'}</div>`;
 const agir=async(f,c,msg)=>{await ok(db.rpc(f,{p:id,c}));toast(msg);show()};
 s.querySelector('#retour').onclick=()=>{vu=null;show()};
 s.querySelector('#donner').onclick=()=>{aAjouter=+s.querySelector('#ajout').value;if(aAjouter)agir('ajouter_carte',aAjouter,'Carte ajoutée')};
 s.querySelectorAll('[data-retirer]').forEach(b=>b.onclick=()=>{b.disabled=true;agir('retirer_carte',+b.dataset.retirer,'Carte retirée')});
 trieur(s);
 voir.disconnect();s.querySelectorAll('img[data-id]').forEach(x=>voir.observe(x));
};
