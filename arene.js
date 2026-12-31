// Mise en scène d'une manche : changement d'unité, pièce, choc des cartes
{const css=document.createElement('style');css.textContent=`
#res .sc{width:100%;max-width:420px;flex:none;position:relative}
.duel{display:grid;grid-template-columns:1fr 1fr;gap:14px}.duel>div{min-width:0}
.duel .card{text-align:left;--box:#17353a;--ink:#e6f2ef;color:#e6f2ef}.duel .stat{display:none}
.duel .force{font-size:44px}.duel .nom{font-weight:800;margin-bottom:6px}
.scene{min-height:190px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;perspective:700px}
.scene h2{margin:0}.scene .evt{display:flex;gap:10px;align-items:center;text-align:left;font-size:17px;border:3px solid #c4f;border-radius:12px;padding:8px 12px;background:#2a1c48}.scene .evt img{width:72px;height:72px;border-radius:8px;flex:none}.scene .evt.bonus{border-color:#4ade80}.scene .evt.malus{border-color:#ff6b6b}.scene p{margin:0}.issue{font-size:15px}
.piece{width:96px;height:96px;position:relative;transform-style:preserve-3d}
.piece span{position:absolute;inset:0;box-sizing:border-box;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;overflow:hidden;color:#2b1d00;background:radial-gradient(circle at 35% 30%,#fff3b0,#e0a100 70%);border:5px solid #b97f00;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.piece span+span{transform:rotateY(180deg);color:#102030;background:radial-gradient(circle at 35% 30%,#fff,#9fb4c4 70%);border-color:#70889a}
#flash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none}`;
document.head.append(css)}

async function manche(d,h,i,score){
 const ids=['a','b'].flatMap(c=>[h.det[c].champ,h.det[c].carte]).filter(x=>x?.has_img).map(x=>x.id);
 const imgs=ids.length?Object.fromEntries((await ok(db.from('cards').select('id,img').in('id',ids))).map(x=>[x.id,x.img])):{};
 const nom=c=>c=='a'?d.na:d.nb,P=c=>Number(c.puissance??PUISS[c.rarity-1]),voirCarte=c=>carte({...c,img:imgs[c.id]||null});
 let vite=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const pause=ms=>new Promise(r=>setTimeout(r,vite?0:ms));
 const anim=async(el,etapes,ms,o={})=>{const a=el.animate(etapes,{duration:vite?1:ms,fill:'forwards',easing:'ease-in-out',...o});await a.finished};
 const o=document.createElement('div');o.id='res';o.onclick=e=>e.stopPropagation();
 o.innerHTML=`<div class="sc"><p>Manche ${i+1}</p><div class="duel">${['a','b'].map(c=>`<div class="${c}"><div class="nom">${esc(nom(c))}</div><div class="pose">${voirCarte(h.det[c].champ)}</div><div class="force">${P(h.det[c].champ)}</div></div>`).join('')}</div><div class="scene"></div><button>Continuer</button></div><div id="flash"></div>`;
 document.body.append(o);
 const $q=x=>o.querySelector(x),scene=$q('.scene'),bouton=$q('button'),val={a:P(h.det.a.champ),b:P(h.det.b.champ)};
 bouton.hidden=true;
 const compter=async(c,v)=>{const el=$q('.'+c+' .force'),de=val[c];val[c]=v;
  el.style.color=v>de?'#4ade80':v<de?'#ff6b6b':'';
  for(let k=1;k<=15;k++){el.textContent=Math.round((de+(v-de)*k/15)*10)/10;await pause(30)}
  await anim(el,[{transform:'scale(1)'},{transform:'scale(1.5)'},{transform:'scale(1)'}],350)};
 const lancer=async(cote,titre)=>{
  scene.innerHTML=`<b>${titre}</b><div class="piece"><span>${esc(nom('a'))}</span><span>${esc(nom('b'))}</span></div>`;
  const fin=1800+(cote=='b'?180:0);
  await anim(scene.querySelector('.piece'),[{transform:'translateY(0) rotateY(0)'},{transform:`translateY(-70px) rotateY(${fin*.6}deg) scale(1.3)`,offset:.5},{transform:`translateY(0) rotateY(${fin}deg)`}],1600,{easing:'cubic-bezier(.3,.1,.3,1)'});
  navigator.vibrate?.(40);scene.insertAdjacentHTML('beforeend',`<h2>${esc(nom(cote))} !</h2>`);await pause(800);
 };
 await Promise.all(['a','b'].map(c=>anim($q('.'+c),[{opacity:0,transform:`translateX(${c=='a'?-100:100}vw)`},{opacity:1,transform:'none'}],500)));
 await pause(600);
 // 1. changements d'unité
 for(const c of ['a','b']){const k=h.det[c].carte;if(k?.kind!='unit')continue;
  scene.innerHTML=`<h2>${esc(nom(c))} change d’unité !</h2>`;const pose=$q('.'+c+' .pose');
  await anim(pose,[{transform:'none',opacity:1},{transform:'translateY(60px) rotateY(90deg) scale(.6)',opacity:0}],400);
  pose.innerHTML=voirCarte(k);
  await anim(pose,[{transform:'translateY(-60px) rotateY(-90deg) scale(1.3)',opacity:0},{transform:'none',opacity:1}],600);
  await compter(c,P(k));await pause(500);
 }
 // 2. événements, une pièce chacun
 for(const c of ['a','b']){const k=h.det[c].carte,cible=h.det[c].cible;if(!cible)continue;
  const m=Number(k.mult??1);
  const effet=m==1?'Ne change rien (×1)':m==0?'Fait tomber la puissance à 0':m<0?`Malus : rend la puissance négative (×${m})`:m>1?`Bonus : multiplie la puissance par ${m}`:`Malus : multiplie la puissance par ${m}`;
  const r=v=>Math.round(v*10)/10;
  scene.innerHTML=`<p>${esc(nom(c))} joue un événement</p><div class="evt ${m>1?'bonus':m<1?'malus':''}">${imgs[k.id]?`<img src="${esc(imgs[k.id])}" alt="">`:''}<div><b>✦ ${esc(k.name)}</b><br>${effet}${k.descr?`<br><small>${esc(k.descr)}</small>`:''}</div></div>${['a','b'].map(x=>`<div class="issue">Si la pièce tombe sur <b>${esc(nom(x))}</b> : ${r(val[x])} → <b>${r(val[x]*m)}</b></div>`).join('')}${d.cote==c?'<button class="go">Lancer la pièce</button>':`<p><b>En attente : ${esc(nom(c))} lance la pièce…</b></p>`}`;
  const go=scene.querySelector('.go'),attente=go&&new Promise(fin=>go.onclick=()=>{go.disabled=true;fin()});
  await anim(scene.querySelector('.evt'),[{transform:'scale(.2)',opacity:0},{transform:'scale(1.08)',opacity:1},{transform:'scale(1)'}],500);
  scene.lastElementChild.scrollIntoView({behavior:'smooth',block:'nearest'});
  const piece={d:d.id,m:i+1,c};
  if(go){await attente;await db.rpc('duel_lancer',piece)}
  // l'autre écran suit dès que la pièce est lancée (45 s maximum si le joueur est absent)
  else for(const debut=Date.now();Date.now()-debut<45000;){if((await db.rpc('duel_lance',piece)).data)break;await new Promise(r=>setTimeout(r,600))}
  await lancer(cible,`Qui subit le ×${m} ?`);
  await anim($q('.'+cible+' .pose'),[{transform:'none',filter:'none'},{transform:'scale(1.08) rotate(3deg)',filter:`drop-shadow(0 0 25px ${m>=1?'#4ade80':'#ff3b3b'})`},{transform:'rotate(-3deg)'},{transform:'none',filter:'none'}],600);
  await compter(cible,val[cible]*m);await pause(400);
 }
 if(h.det.a.cible&&h.det.a.cible==h.det.b.cible){scene.innerHTML=`<h2>Double effet sur ${esc(nom(h.det.a.cible))} !</h2>`;await pause(1200)}
 // 3. le choc
 scene.innerHTML='<h2>⚔ Choc !</h2>';await pause(500);
 const x=$q('.a .pose'),y=$q('.b .pose');
 await Promise.all([anim(x,[{transform:'none'},{transform:'translateX(-25px) rotate(-10deg)'}],450),anim(y,[{transform:'none'},{transform:'translateX(25px) rotate(10deg)'}],450)]);
 await Promise.all([anim(x,[{transform:'translateX(-25px) rotate(-10deg)'},{transform:'translateX(30%) rotate(6deg) scale(1.1)'}],180,{easing:'ease-in'}),anim(y,[{transform:'translateX(25px) rotate(10deg)'},{transform:'translateX(-30%) rotate(-6deg) scale(1.1)'}],180,{easing:'ease-in'})]);
 navigator.vibrate?.([80,40,120]);
 anim($q('#flash'),[{opacity:.9},{opacity:0}],400);
 await anim($q('.sc'),[0,-12,12,-8,8,0].map(v=>({transform:`translateX(${v}px)`})),350);
 if(h.a.total==h.b.total)await lancer(h.g,'Égalité ! La pièce décide');
 const p=h.g=='a'?'b':'a';
 await Promise.all([anim($q('.'+h.g+' .pose'),[{transform:'none',filter:'none'},{transform:'scale(1.12)',filter:'drop-shadow(0 0 22px #ffd45c)'}],500),
  anim($q('.'+p+' .pose'),[{transform:'none',filter:'none',opacity:1},{transform:`translateY(30px) rotate(${p=='a'?-14:14}deg) scale(.85)`,filter:'grayscale(1)',opacity:.5}],500)]);
 const perdu=d.cote&&h.g!=d.cote;
 scene.innerHTML=`<h2 class="${perdu?'rouge':'vert'}">${!d.cote?esc(nom(h.g))+' remporte la manche':perdu?'MANCHE PERDUE':'MANCHE GAGNÉE'}</h2><p>${esc(d.na)} ${score.a} – ${score.b} ${esc(d.nb)}</p>`;
 bouton.hidden=false;bouton.scrollIntoView({behavior:'smooth',block:'nearest'});
 await new Promise(fini=>bouton.onclick=()=>{o.remove();fini()});
}
