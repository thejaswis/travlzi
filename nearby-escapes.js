(() => {
  "use strict";
  const STORE = "travlzi.trip.v1";
  // Only show routes whose destination already has a curated activity library.
  const routesByOrigin = {
    delhi: [
      {origin:"Delhi",destination:"Agra",key:"agra",headline:"Taj Mahal, Agra Fort and Mughal heritage",reason:"A classic heritage extension with a full day to explore.",distance:"About 230 km by road",time:"Allow around 3.5–4.5 hours each way by car.",days:1,nights:1,transferMinutes:240,transport:[1800,3500],stay:[1500,3000],meals:[1200,2000],local:[700,1300],activities:[700,1400]},
      {origin:"Delhi",destination:"Jaipur",key:"jaipur",headline:"Forts, palaces and colourful bazaars",reason:"Add Rajasthan's Pink City for architecture, food and lively markets.",distance:"About 280 km by road",time:"Allow around 5–6 hours by car, depending on traffic.",days:2,nights:1,transferMinutes:300,transport:[2200,4200],stay:[1800,3600],meals:[1600,2600],local:[900,1600],activities:[900,1800]},
      {origin:"Delhi",destination:"Rishikesh",key:"rishikesh",headline:"River views and Himalayan foothills",reason:"A slower nature-and-culture break beside the Ganga.",distance:"About 240 km by road",time:"Allow around 5–6.5 hours by car, depending on traffic.",days:2,nights:1,transferMinutes:300,transport:[2200,4200],stay:[1600,3200],meals:[1400,2300],local:[800,1500],activities:[600,1600]}
    ],
    bengaluru: [
      {origin:"Bengaluru",destination:"Mysuru",key:"mysuru",headline:"Palaces, gardens and heritage",reason:"A relaxed cultural extension with the palace, historic markets and gardens.",distance:"About 118 km on the expressway corridor",time:"The expressway corridor is about 75 minutes; allow extra time for city approaches and stops.",days:1,nights:0,transferMinutes:120,transport:[500,1200],stay:[0,0],meals:[600,1000],local:[300,700],activities:[300,800]}
    ]
  };
  const slug = s => String(s || "").trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").replace(/^new-delhi$/,"delhi").replace(/^bangalore$/,"bengaluru").replace(/^mysore$/,"mysuru");
  const readTrip = () => { try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch (_) { return null; } };
  const fmt = n => "₹" + Math.round(n).toLocaleString("en-IN");
  const make = (tag, cls, txt) => { const n=document.createElement(tag); if(cls)n.className=cls; if(txt!==undefined)n.textContent=txt; return n; };
  const estimate = (route, count) => {
    const parts=["transport","stay","meals","local","activities"].map(k=>route[k]);
    const low=parts.reduce((s,v)=>s+v[0],0), high=parts.reduce((s,v)=>s+v[1],0);
    const per={min:Math.round(low*1.1/100)*100,max:Math.round(high*1.1/100)*100};
    return {per,group:{min:per.min*count,max:per.max*count}};
  };
  let dialog=null, floating=null, currentRoutes=[], currentTrip=null;
  const selectedNames = trip => new Set((Array.isArray(trip?.nearbyEscapes)?trip.nearbyEscapes:[]).map(x=>slug(x.destination)));
  function ensureUI(){
    if(dialog)return;
    dialog=make("dialog","nearby-escapes-dialog");
    const shell=make("div","nearby-escapes-shell");
    const top=make("div","nearby-escapes-top");
    top.append(make("p","nearby-escapes-kicker","TRAVLZI · BUILD YOUR OWN EXTENSION"));
    const close=make("button","nearby-escapes-close","×");close.type="button";close.setAttribute("aria-label","Close suggestions");close.addEventListener("click",()=>dialog.close());top.append(close);
    const title=make("h2","","Add another destination, your way");
    const intro=make("p","nearby-escapes-intro","Pick any options you like. You can add one, several, or none now—and come back to the others later.");
    const selected=make("section","nearby-escapes-selected");
    const selectedTitle=make("h3","","Added to your trip");
    const selectedList=make("div","nearby-escapes-selected-list");
    selected.append(selectedTitle,selectedList);
    const list=make("div","nearby-escapes-options");
    const footer=make("p","nearby-escapes-note","Budget and journey figures are indicative planning estimates, not live fares or confirmed availability. Each extension is added independently; your existing itinerary is preserved.");
    shell.append(top,title,intro,selected,list,footer);dialog.append(shell);
    dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
    dialog.addEventListener("cancel",e=>{e.preventDefault();dialog.close();});
    document.body.append(dialog);
    floating=make("button","nearby-escapes-floating");
    floating.type="button";floating.addEventListener("click",()=>openOptions(false));
    floating.hidden=true;document.body.append(floating);
  }
  function renderOptions(){
    if(!dialog||!currentTrip)return;
    const list=dialog.querySelector(".nearby-escapes-options");
    const selectedList=dialog.querySelector(".nearby-escapes-selected-list");
    const selectedSection=dialog.querySelector(".nearby-escapes-selected");
    list.replaceChildren();selectedList.replaceChildren();
    const chosen=selectedNames(currentTrip),travellers=Math.max(1,Number(currentTrip.travellers)||1);
    let remaining=0,added=0;
    currentRoutes.forEach(route=>{
      const isAdded=chosen.has(slug(route.destination));
      const card=make("article","nearby-escapes-option"+(isAdded?" is-added":""));
      const content=make("div","nearby-escapes-option-content");
      content.append(make("p","nearby-escapes-route",route.origin+" → "+route.destination));
      content.append(make("h3","",route.destination));
      content.append(make("p","nearby-escapes-reason",route.reason));
      const metrics=make("div","nearby-escapes-option-metrics");
      metrics.append(make("span","", "+"+route.days+" "+(route.days===1?"day":"days")+(route.nights?" · "+route.nights+" night":"")));
      metrics.append(make("span","",route.distance));
      const cost=estimate(route,travellers);
      metrics.append(make("strong","",fmt(cost.per.min)+"–"+fmt(cost.per.max)+" / person"));
      content.append(metrics);
      const journey=make("p","nearby-escapes-journey",route.time);content.append(journey);
      const action=make("button","nearby-escapes-add",isAdded?"✓ Added to trip":"＋ Add "+route.destination);
      action.type="button";action.disabled=isAdded;
      action.addEventListener("click",()=>addRoute(route,action));
      card.append(content,action);
      if(isAdded){added++;selectedList.append(make("span","nearby-escapes-selected-chip","✓ "+route.destination));}
      else {remaining++;list.append(card);}
    });
    selectedSection.hidden=!added;
    if(!remaining)list.append(make("p","nearby-escapes-all-added","You've added every suggestion. Your trip is still yours to customise."));
    if(floating){
      floating.hidden=false;
      floating.textContent=remaining ? "Explore "+remaining+" more extension"+(remaining===1?"":"s")+"  ↓" : "View added extensions";
    }
  }
  async function addRoute(route,button){
    const trip=readTrip();
    if(!trip||selectedNames(trip).has(slug(route.destination)))return;
    const count=Math.max(1,Number(trip.travellers)||1),cost=estimate(route,count);
    const allowance=Math.round((cost.per.min+cost.per.max)/2/100)*100;
    if(button){button.disabled=true;button.textContent="Building your extension…";}
    try{
      const ok=await window.TRAVLZI_PLANNER?.addNearbyEscape?.({
        destination:route.destination,destinationKey:route.key,extraDays:route.days,extraNights:route.nights,
        transportCostPerPerson:Math.round((route.transport[0]+route.transport[1])/2),
        transferMinutes:route.transferMinutes,
        additionalBudgetPerPerson:allowance,routeLabel:route.origin+" → "+route.destination
      });
      if(!ok){if(button){button.disabled=false;button.textContent="＋ Add "+route.destination;}return;}
      currentTrip=readTrip()||trip;
      renderOptions();
    }catch(error){
      console.error("Could not add destination extension:",error);
      if(button){button.disabled=false;button.textContent="＋ Add "+route.destination;}
    }
  }
  function openOptions(showModal=true){
    const trip=readTrip();if(!trip)return;
    const origin=slug(trip.destination);
    currentRoutes=routesByOrigin[origin]||[];
    currentTrip=trip;
    if(!currentRoutes.length)return;
    ensureUI();renderOptions();
    if(showModal&&!dialog.open)dialog.showModal();
    else if(!showModal&&!dialog.open)dialog.showModal();
  }
  function onBuilt(){
    const trip=readTrip();if(!trip?.destination||!Array.isArray(trip.days)||!trip.days.length)return;
    const origin=slug(trip.destination),routes=routesByOrigin[origin]||[];
    if(!routes.length)return;
    const curated=window.TRAVLZI_CURATED_DESTINATIONS||{};
    currentRoutes=routes.filter(r=>Array.isArray(curated[r.key]?.places)&&curated[r.key].places.length);
    if(!currentRoutes.length)return;
    currentTrip=trip;ensureUI();renderOptions();
    if(!dialog.open)dialog.showModal();
  }
  window.addEventListener("travlzi:itinerary-built",()=>window.setTimeout(onBuilt,180),{passive:true});
})();