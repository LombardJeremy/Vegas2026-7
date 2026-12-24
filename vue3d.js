// Aperçu 3D : toucher une carte l'ouvre en grand
(()=>{
const css=document.createElement('style');
css.textContent=`.card{cursor:pointer}
#v3{position:fixed;inset:0;z-index:20;background:radial-gradient(circle,#1d3f46ee,#050c0ef7);display:flex;align-items:center;justify-content:center;perspective:1100px;touch-action:none;animation:v3f .25s;color:#102a2c}
#v3 .zoom{animation:v3z .5s cubic-bezier(.2,1.3,.4,1)}
#v3 .obj{position:relative;width:min(80vw,46vh,340px);aspect-ratio:5/7;transform-style:preserve-3d;cursor:grab;user-select:none;-webkit-user-select:none}
#v3 .face{position:absolute;inset:0;box-sizing:border-box;border:10px solid var(--r);border-radius:18px;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#0e1114;color:#f2f2f2;box-shadow:0 0 40px var(--r)}
#v3 .av{display:flex;flex-direction:column;padding:10px;transform:translateZ(1px)}
#v3 .av img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;pointer-events:none;margin-bottom:8px;flex:none}
#v3 .av b{font-size:18px;line-height:1.2}#v3 .av p{margin:2px 0;font-size:13px;overflow:hidden;flex:none}
#v3 .av .vide{aspect-ratio:1;flex:none;background:#8883;margin-bottom:8px}
#v3 .av b,#v3 .av .desc{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;flex:none}
#v3 .av .desc{-webkit-line-clamp:3}
#v3 .dos{transform:rotateY(180deg) translateZ(1px);background:repeating-conic-gradient(from 0deg,#0d6e6a 0 15deg,#12383c 0 30deg);display:flex;align-items:center;justify-content:center;font-size:80px;color:#ffd866}
#v3 .av::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent calc(var(--x) - 18%),#fff6 var(--x),transparent calc(var(--x) + 18%))}
#v3 .holo::before{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(115deg,transparent calc(var(--x) - 32%),#ff5fa2 calc(var(--x) - 20%),#ffe45c calc(var(--x) - 10%),#5cffb0 var(--x),#55cfff calc(var(--x) + 10%),#c58bff calc(var(--x) + 20%),transparent calc(var(--x) + 32%));opacity:var(--o)}
#v3 button{position:absolute;top:calc(12px + env(safe-area-inset-top));right:12px;background:#fff2;color:#fff;width:44px;height:44px;border-radius:50%}
#v3 small{position:absolute;bottom:calc(20px + env(safe-area-inset-bottom));color:#cfe}
#v3 .face.prisma{border-color:transparent;background:linear-gradient(#0e1114,#0e1114) padding-box,conic-gradient(#f06,#fc0,#3f9,#0cf,#c4f,#f06) border-box}
@keyframes v3f{from{opacity:0}}@keyframes v3z{from{transform:scale(.3) rotate(-8deg)}}`;
document.head.append(css);

function ouvrir(carte){
 const copie=carte.cloneNode(true);
 copie.querySelectorAll('button,input').forEach(e=>e.remove());
 copie.querySelectorAll('p').forEach(p=>{if(/^×|^En vente$/.test(p.textContent))p.remove()});
 const rarete=copie.querySelector('p')?.textContent;
 const holo={'Épique':.22,'Légendaire':.38,'Prismatique':.55}[rarete];
 const v=document.createElement('div');v.id='v3';
 v.style.setProperty('--r',carte.style.getPropertyValue('--r'));
 v.innerHTML=`<button aria-label="Fermer">✕</button><div class="zoom"><div class="obj"><div data-r="${carte.dataset.r}" class="face av ${holo?'holo':''} ${rarete=='Prismatique'?'prisma':''}" style="--o:${holo||0}">${copie.innerHTML}</div><div class="face dos">★</div></div></div><small>Glisse pour faire tourner la carte</small>`;
 document.body.append(v);document.body.style.overflow='hidden';
 const o=v.querySelector('.obj');
 let ry=0,rx=0,depart=null;
 const poser=()=>{o.style.transform=`rotateX(${rx}deg) rotateY(${ry}deg)`;v.style.setProperty('--x',(50+Math.sin(ry*Math.PI/180)*100+rx*2)+'%')};
 poser();
 o.onpointerdown=e=>{depart={x:e.clientX,y:e.clientY,ry,rx};o.setPointerCapture(e.pointerId);o.style.transition='none'};
 o.onpointermove=e=>{if(!depart)return;ry=depart.ry+(e.clientX-depart.x)*.6;rx=Math.max(-20,Math.min(20,depart.rx-(e.clientY-depart.y)*.2));poser()};
 o.onpointerup=o.onpointercancel=()=>{depart=null;ry=Math.round(ry/180)*180;rx=0;o.style.transition='transform .5s cubic-bezier(.2,1.4,.4,1)';poser()};
 const fermer=()=>{v.remove();document.body.style.overflow='';removeEventListener('keydown',touche)};
 const touche=e=>{if(e.key=='Escape')fermer()};
 addEventListener('keydown',touche);
 v.querySelector('button').onclick=fermer;
 v.onclick=e=>{if(e.target==v)fermer()};
}
document.addEventListener('click',e=>{
 const c=e.target.closest('.card');
 if(c&&!e.target.closest('button,input'))ouvrir(c);
});
})();
