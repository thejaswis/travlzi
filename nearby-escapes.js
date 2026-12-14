(() => {
  "use strict";
  const STORE = "travlzi.trip.v1";
  const routes = [
    {origin:"Delhi",destination:"Agra",key:"agra",headline:"See the Taj Mahal and Agra Fort",reason:"A rewarding heritage extension from Delhi, with Mughal architecture and a very different pace.",distance:"About 230 km by road",time:"Allow around 3.5–4.5 hours each way by car in normal conditions.",days:1,nights:1,transport:[1800,3500],stay:[1500,3000],meals:[1200,2000],local:[700,1300],activities:[700,1400],source:"https://www.goindiacab.com/delhi-to-agra-distance",sourceLabel:"Delhi–Agra road estimate"},
    {origin:"Bengaluru",destination:"Mysuru",key:"mysuru",headline:"Add Mysuru's palaces and heritage",reason:"A relaxed cultural extension with the palace, historic markets and gardens.",distance:"About 118 km on the expressway corridor",time:"The expressway corridor is about 75 minutes; allow extra time for city approaches and stops.",days:1,nights:0,transport:[500,1200],stay:[0,0],meals:[600,1000],local:[300,700],activities:[300,800],source:"https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2272639&lang=2&reg=48",sourceLabel:"Government update on the Bengaluru–Mysuru Expressway"}
  ];
  const fmt=n=>"₹"+Math.round(n).toLocaleString("en-IN");
  const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
  const slug=s=>String(s||"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").replace(/^new-delhi$/,"delhi").replace(/^bangalore$/,"bengaluru").replace(/^mysore$/,"mysuru");
  const readTrip=()=>{try{return JSON.parse(localStorage.getItem(STORE)||"null");}catch(_){return null;}};
  const dismissed=(trip,route)=>"travlzi.nearbyEscapes.dismissed.v1."+[slug(trip.destination),slug(route.destination),trip.startDate].join(".");
  function budget(route,count){
    const parts=["transport","stay","meals","local","activities"].map(k=>route[k]);
    const low=parts.reduce((s,v)=>s+v[0],0),high=parts.reduce((s,v)=>s+v[1],0);
    const per={min:Math.round(low*1.1/100)*100,max:Math.round(high*1.1/100)*100};
    return {per,group:{min:per.min*count,max:per.max*count}};
  }
  let dialog=null,activeRoute=null;
  function buildDialog(){
    if(dialog)return dialog;
    dialog=make("dialog","nearby-escapes-dialog");
    const shell=make("div","nearby-escapes-shell");
    const top=make("div","nearby-escapes-top");
    top.append(make("p","nearby-escapes-kicker","TRAVLZI NEARBY ESCAPES"));
    const close=make("button","nearby-escapes-close","×");close.type="button";close.setAttribute("aria-label","Close");close.addEventListener("click",dismiss);top.append(close);
    const title=make("h2","","A little more adventure?");
    const intro=make("p","nearby-escapes-intro","There's another lovely place within reach of your trip.");
    const card=make("article","nearby-escapes-card");
    const photo=make("div","nearby-escapes-photo","A nearby story to add");
    const body=make("div","nearby-escapes-body");
    const route=make("p","nearby-escapes-route"),headline=make("h3"),reason=make("p","nearby-escapes-reason");
    const metrics=make("div","nearby-escapes-metrics"),days=make("div","nearby-escapes-metric"),cost=make("div","nearby-escapes-metric");metrics.append(days,cost);
    const journey=make("p","nearby-escapes-journey"),costs=make("div","nearby-escapes-costs"),revised=make("div","nearby-escapes-revised");
    const source=make("a","nearby-escapes-source","How this journey estimate was sourced ↗");source.target="_blank";source.rel="noopener noreferrer";
    const note=make("p","nearby-escapes-note","All budget figures are indicative planning allowances, not live fares, hotel quotes or confirmed availability. Journey time varies with your exact start point, traffic and stops.");
    const actions=make("div","nearby-escapes-actions");
    const map=make("a","button button-outline","Check route ↗");map.target="_blank";map.rel="noopener noreferrer";
    const later=make("button","button button-outline","Maybe later");later.type="button";later.addEventListener("click",dismiss);
    const add=make("button","button button-primary","Add this escape");add.type="button";add.addEventListener("click",accept);
    actions.append(map,later,add);body.append(route,headline,reason,metrics,journey,costs,revised,source,note,actions);card.append(photo,body);
    shell.append(top,title,intro,card);dialog.append(shell);
    dialog._ui={route,headline,reason,days,cost,journey,costs,revised,source,map,add};
    dialog.addEventListener("click",e=>{if(e.target===dialog)dismiss();});
    dialog.addEventListener("cancel",e=>{e.preventDefault();dismiss();});
    document.body.append(dialog);return dialog;
  }
  function dismiss(){const trip=readTrip();if(trip&&activeRoute)try{localStorage.setItem(dismissed(trip,activeRoute),"1");}catch(_){}if(dialog?.open)dialog.close();}
  function accept(){
    if(!activeRoute||!window.TRAVLZI_PLANNER?.addNearbyEscape)return;
    const trip=readTrip(),cost=budget(activeRoute,Math.max(1,Number(trip?.travellers)||1));
    const allowance=Math.round((cost.per.min+cost.per.max)/2/100)*100;
    const ok=window.TRAVLZI_PLANNER.addNearbyEscape({destination:activeRoute.destination,destinationKey:activeRoute.key,extraDays:activeRoute.days,extraNights:activeRoute.nights,transportCostPerPerson:Math.round((activeRoute.transport[0]+activeRoute.transport[1])/2),additionalBudgetPerPerson:allowance,routeLabel:activeRoute.origin+" → "+activeRoute.destination});
    if(ok){try{localStorage.setItem(dismissed(trip,activeRoute),"accepted");}catch(_){}dialog.close();}
  }
  function show(route,trip){
    const ui=buildDialog()._ui;activeRoute=route;
    const travellers=Math.max(1,Number(trip.travellers)||1),cost=budget(route,travellers),current=Math.max(0,Number(trip.budget)||0);
    ui.route.textContent=route.origin+"  →  "+route.destination;ui.headline.textContent=route.headline;ui.reason.textContent=route.reason;
    ui.days.replaceChildren(make("strong","", "+"+route.days),make("span","", "extra day · "+(route.nights?route.nights+" overnight stay":"day visit")));
    ui.cost.replaceChildren(make("strong","",fmt(cost.per.min)+"–"+fmt(cost.per.max)),make("span","","extra per person"));
    ui.journey.textContent=route.distance+" · "+route.time;
    ui.costs.replaceChildren();
    [["Intercity transport",route.transport],...(route.nights?[["Accommodation · 1 night",route.stay]]:[]),["Meals",route.meals],["Local transport",route.local],["Entry & activities",route.activities]].forEach(([label,v])=>{
      const line=make("div","nearby-escapes-cost-line");line.append(make("span","",label),make("strong","",fmt(v[0])+"–"+fmt(v[1])+" per person"));ui.costs.append(line);
    });
    const revisedMin=current+cost.per.min,revisedMax=current+cost.per.max;
    ui.revised.replaceChildren(make("span","","Revised per-person budget allowance"),make("strong","",fmt(revisedMin)+"–"+fmt(revisedMax)),make("small","",fmt(cost.group.min)+"–"+fmt(cost.group.max)+" additional group cost · revised group allowance "+fmt(revisedMin*travellers)+"–"+fmt(revisedMax*travellers)));
    ui.source.href=route.source;ui.source.textContent=route.sourceLabel+" ↗";
    ui.map.href="https://www.google.com/maps/dir/?api=1&origin="+encodeURIComponent(route.origin)+"&destination="+encodeURIComponent(route.destination)+"&travelmode=driving";
    ui.add.textContent="Add "+route.destination+" to my trip";
    buildDialog().showModal();
  }
  function check(){
    const trip=readTrip();if(!trip?.destination||!Array.isArray(trip.days)||!trip.days.length||dialog?.open)return;
    const route=routes.find(r=>slug(r.origin)===slug(trip.destination));if(!route)return;
    if(!window.TRAVLZI_CURATED_DESTINATIONS?.[route.key]?.places?.length)return;
    if(localStorage.getItem(dismissed(trip,route)))return;
    show(route,trip);
  }
  const original=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){original.call(this,key,value);if(key===STORE)window.setTimeout(check,100);};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",check,{once:true});else window.setTimeout(check,350);
})();