(()=>{"use strict";
const API="https://fpaaenz7i5.execute-api.ap-south-1.amazonaws.com";
const keys=["travlzi.accessToken","travlzi.idToken","travlzi.refreshToken"];
const $=s=>document.querySelector(s);
const nav=$("[data-travlzi-nav]"),slot=$("[data-auth-slot]");
if(!nav||!slot)return;
const token=()=>sessionStorage.getItem(keys[0])||"";
function claims(){try{const raw=sessionStorage.getItem(keys[1]);if(!raw)return{};return JSON.parse(atob(raw.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));}catch{return{};}}
function initials(name){return String(name||"T").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase()||"T";}
function render(name){
 slot.replaceChildren();
 if(!token()){
  const a=document.createElement("a");a.className="travlzi-signin";a.href="account.html";a.textContent="Sign in";slot.append(a);return;
 }
 const wrap=document.createElement("div");wrap.className="travlzi-auth-slot";
 const btn=document.createElement("button");btn.type="button";btn.className="travlzi-profile-button";btn.setAttribute("aria-haspopup","true");btn.setAttribute("aria-expanded","false");
 const avatar=document.createElement("span");avatar.className="travlzi-avatar";avatar.textContent=initials(name);
 const label=document.createElement("span");label.className="travlzi-profile-name";label.textContent=name||"My profile";
 const chevron=document.createElement("span");chevron.className="travlzi-chevron";chevron.textContent="▾";
 btn.append(avatar,label,chevron);
 const menu=document.createElement("div");menu.className="travlzi-profile-menu";menu.hidden=true;
 const profile=document.createElement("a");profile.href="account.html";profile.textContent="My profile";
 const signout=document.createElement("button");signout.type="button";signout.textContent="Sign out";
 btn.addEventListener("click",()=>{menu.hidden=!menu.hidden;btn.setAttribute("aria-expanded",String(!menu.hidden));});
 signout.addEventListener("click",()=>{keys.forEach(k=>sessionStorage.removeItem(k));render();window.dispatchEvent(new CustomEvent("travlzi:auth-changed",{detail:{signedOut:true}}));});
 menu.append(profile,signout);wrap.append(btn,menu);slot.append(wrap);
}
const c=claims();let displayName=c.name||c.given_name||c.email?.split("@")[0]||"My profile";
render(displayName);
if(token()){
 fetch(API+"/api/profile",{headers:{Authorization:"Bearer "+token()}})
  .then(r=>r.ok?r.json():null).then(data=>{const name=data?.profile?.displayName||displayName;if(token())render(name);})
  .catch(()=>{});
}
document.addEventListener("click",e=>{const wrap=e.target.closest(".travlzi-auth-slot");if(!wrap)slot.querySelector(".travlzi-profile-menu")?.setAttribute("hidden","");});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){const m=slot.querySelector(".travlzi-profile-menu");if(m)m.hidden=true;slot.querySelector(".travlzi-profile-button")?.setAttribute("aria-expanded","false");}});
document.querySelector(".travlzi-menu-toggle")?.addEventListener("click",()=>{const open=nav.classList.toggle("open");document.querySelector(".travlzi-menu-toggle").setAttribute("aria-expanded",String(open));});
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");document.querySelector(".travlzi-menu-toggle")?.setAttribute("aria-expanded","false");}));
window.addEventListener("travlzi:auth-changed",()=>{
 const fallback=claims().name||claims().email?.split("@")[0]||"My profile";
 render(fallback);
 if(token())fetch(API+"/api/profile",{headers:{Authorization:"Bearer "+token()}})
  .then(r=>r.ok?r.json():null).then(data=>{if(token())render(data?.profile?.displayName||fallback);})
  .catch(()=>{});
});
})();