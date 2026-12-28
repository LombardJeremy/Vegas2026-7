// Badges NEW et ouverture de plusieurs boosters
(()=>{
const css=document.createElement('style');
css.textContent=`.card{position:relative}.card .neuf{position:absolute;top:-4px;left:-4px;z-index:1;background:#e5254f;color:#fff;font:800 12px sans-serif;padding:3px 9px;border-radius:99px;box-shadow:0 2px 8px #0008}#v3 .neuf{display:none}`;
css.textContent+=`
#fete{position:fixed;inset:0;z-index:30;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#050c0ef2;color:#fff;text-align:center;animation:fond .3s}
#fete h2{margin:0;z-index:1;text-shadow:0 0 16px var(--r);animation:pop .6s .3s cubic-bezier(.2,1.6,.4,1) backwards}
#fete .card{z-index:1;width:min(66vw,34vh,260px);--box:#17353a;--ink:#e6f2ef;color:#e6f2ef;box-shadow:0 0 50px var(--r);animation:arrive 1s cubic-bezier(.2,1.2,.4,1) backwards}
#fete small{z-index:1}
#fete .rayons{position:absolute;width:220vmax;height:220vmax;left:calc(50% - 110vmax);top:calc(50% - 110vmax);background:repeating-conic-gradient(var(--r) 0 6deg,transparent 0 20deg);opacity:.2;animation:tourne 14s linear infinite;-webkit-mask:radial-gradient(#000,transparent 60%);mask:radial-gradient(#000,transparent 60%)}
#fete i{position:absolute;left:50%;top:50%;width:8px;height:8px;border-radius:50%;background:var(--r);opacity:0;animation:eclat 1.4s .5s ease-out}
@keyframes fond{from{opacity:0}}@keyframes pop{from{opacity:0;transform:scale(.3)}}@keyframes arrive{from{opacity:0;transform:perspective(900px) rotateY(540deg) scale(.1)}}@keyframes tourne{to{transform:rotate(360deg)}}@keyframes eclat{from{opacity:1;transform:none}to{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.3)}}`;
document.head.append(css);

// Révélation plein écran d'une carte Épique ou mieux, obtenue pour la première fois
async function celebrer(liste){
 for(const c of liste){
  const img=c.has_img?(await ok(db.from('cards').select('img').eq('id',c.id).single())).img:null;
  await new Promise(fini=>{
   const o=document.createElement('div'),[nom,couleur]=R[c.rarity-1];
   o.id='fete';o.style.setProperty('--r',couleur);
   o.innerHTML=`<div class="rayons"></div>${Array.from({length:28},(_,i)=>{const a=i/28*6.283,d=35+Math.random()*25;return `<i style="--dx:${Math.cos(a)*d}vmax;--dy:${Math.sin(a)*d}vmax"></i>`}).join('')}<h2>Nouvelle carte ${nom} !</h2>${carte({...c,img})}<small>Touche pour continuer</small>`;
   const debut=Date.now();
   o.onclick=e=>{e.stopPropagation();if(Date.now()-debut<900)return;o.remove();fini()};
   document.body.append(o);navigator.vibrate?.(80);
  });
 }
}
const badge=c=>c.insertAdjacentHTML('beforeend','<span class="neuf">NEW</span>');
const mes=()=>ok(db.from('decouvertes').select('card,vue').eq('player',me.id));

// Galerie : la carte est marquée comme vue quand elle passe à l'écran
let aMarquer=new Set(),attente;
const regard=new IntersectionObserver(es=>{
 es.filter(e=>e.isIntersecting).forEach(e=>{regard.unobserve(e.target);aMarquer.add(+e.target.dataset.id)});
 clearTimeout(attente);
 attente=setTimeout(()=>{const ids=[...aMarquer];aMarquer.clear();if(ids.length)ok(db.rpc('marquer_vues',{ids}))},600);
},{threshold:.6});
const galerieAvant=pages.Galerie;
pages.Galerie=async s=>{
 const [,d]=await Promise.all([galerieAvant(s),mes()]);
 const neuves=new Set(d.filter(x=>!x.vue).map(x=>x.card));
 regard.disconnect();
 s.querySelectorAll('.grid .card').forEach(c=>{if(neuves.has(+c.dataset.id)){badge(c);regard.observe(c)}});
};

// Boosters : choix du nombre à ouvrir
const boostersAvant=pages.Boosters;
pages.Boosters=async s=>{
 await boostersAvant(s);
 const b=s.querySelector('button[onclick^="ouvrir"]');if(!b)return;
 const max=Math.min(20,me.boosters),d=document.createElement('div');
 d.innerHTML=`<label>Combien de boosters ? (max ${max})<input type="number" inputmode="numeric" min="1" max="${max}" value="1"></label>${[1,5,10].filter(n=>n<=max).map(n=>`<button data-q="${n}">×${n}</button>`).join('')}<button class="go">Ouvrir</button>`;
 const champ=d.querySelector('input');
 d.querySelectorAll('[data-q]').forEach(x=>x.onclick=()=>champ.value=x.dataset.q);
 d.querySelector('.go').onclick=async e=>{
  const q=Number(champ.value);if(!Number.isInteger(q)||q<1||q>max)return toast('Entre 1 et '+max);
  const bouton=e.target;bouton.disabled=true;
  try{
   const avant=new Set((await mes()).map(x=>x.card));
   const tirees=await ok(db.rpc('open_boosters',{q}).select('id,name,rarity,descr,v,has_img,kind,puissance,mult'));
   me.boosters-=q;montrer(tirees,avant,q);
  }catch(err){bouton.disabled=false;throw err}
 };
 b.replaceWith(d);
};
function montrer(tirees,avant,q){
 const s=$('s'),taille=tirees.length/q,deja=new Set(avant);
 const paquet=k=>{
  const cartes=tirees.slice(k*taille,(k+1)*taille);
  const neuves=[...new Map(cartes.filter(c=>!deja.has(c.id)).map(c=>[c.id,c])).values()];
  s.innerHTML=`<button id="suite">${k<q-1?'Booster suivant':'Continuer'}</button><p>${q>1?`Booster ${k+1} / ${q}`:'Ton booster'}</p><div class="grid tir">${cartes.map(c=>carte({...c,img:c.has_img?VIDE:null}).replace('<img ',`<img data-id="${c.id}" data-v="${c.v}" `)).join('')}</div>`;
  s.querySelector('#suite').onclick=()=>{if(k<q-1){paquet(k+1);scrollTo(0,0)}else show()};
  s.querySelectorAll('.grid .card').forEach((el,x)=>{
   el.style.animationDelay=Math.min(x,15)*.15+'s';
   if(!deja.has(+el.dataset.id)){badge(el);deja.add(+el.dataset.id)}
  });
  voir.disconnect();s.querySelectorAll('img[data-id]').forEach(x=>voir.observe(x));
  // la plus rare est révélée en dernier
  celebrer(neuves.filter(c=>c.rarity>=4).sort((a,b)=>a.rarity-b.rarity));
 };
 paquet(0);
}
})();

// Booster gratuit toutes les 8 h (l'heure est contrôlée par le serveur)
(()=>{
const avant=pages.Boosters;
pages.Boosters=async s=>{
 const [,reste]=await Promise.all([avant(s),ok(db.rpc('daily_attente'))]);
 const d=document.createElement('div');d.className='row';
 d.innerHTML=`<b>Booster gratuit</b><p></p><button>Récupérer mon booster</button>`;
 const t=d.querySelector('p'),b=d.querySelector('button'),fin=Date.now()+reste*1000;
 let affiche=false,minuteur;
 const maj=()=>{
  if(d.isConnected)affiche=true;else if(affiche)return clearInterval(minuteur);
  const x=Math.max(0,Math.ceil((fin-Date.now())/1000)),n=v=>String(v).padStart(2,'0');
  t.textContent=x?`Prochain dans ${Math.floor(x/3600)} h ${n(Math.floor(x/60)%60)} min ${n(x%60)} s`:'Disponible !';
  b.hidden=x>0;
 };
 b.onclick=async()=>{b.disabled=true;await ok(db.rpc('daily_prendre'));toast('1 booster ajouté');show()};
 maj();minuteur=setInterval(maj,1000);
 s.prepend(d);
};
})();
