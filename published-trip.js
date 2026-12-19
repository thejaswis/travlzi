(()=>{"use strict";
const root=document.getElementById("trip-content");
const slug=new URLSearchParams(location.search).get("slug")||"";
const trips={
 "chikkamagaluru-family-jan-2027":{file:"published-trips/chikkamagaluru-family-jan-2027.json",image:"images/Chikkamagaluru Family Adventure Getaway.png",theme:"mountain",kind:"FAMILY ADVENTURE",tagline:"Coffee country, mountain air & family time"},
 "pondicherry-womens-jan-2027":{file:"published-trips/pondicherry-womens-jan-2027.json",image:"images/Pondicherry Women’s Group Getaway.png",theme:"coast",kind:"WOMEN’S GROUP GETAWAY",tagline:"Slow coastal days, colourful streets & good company"}
};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateLabel=(value,opts)=>new Date(value+"T12:00:00").toLocaleDateString("en-IN",opts);
function render(data,config){
 const start=dateLabel(data.startDate,{day:"numeric",month:"short"}),end=dateLabel(data.endDate,{day:"numeric",month:"short",year:"numeric"});
 const dates=start+" – "+end;
 const guests=(Number(data.adults)||1)+" adult"+((Number(data.adults)||1)===1?"":"s")+(Number(data.children)>0?" · "+Number(data.children)+" children":"");
 const days=data.days||[];
 const hero='<section class="published-hero published-theme-'+config.theme+'"><div class="published-hero-copy"><p class="published-kicker">TRAVLZI <span>·</span> '+esc(config.kind)+'</p><p class="published-overline">'+esc(config.tagline)+'</p><h1>'+esc(data.title)+'</h1><p class="published-summary">'+esc(data.summary)+'</p><div class="published-hero-facts"><span><b>DATES</b>'+esc(dates)+'</span><span><b>FROM</b>'+esc(data.origin||"")+'</span><span><b>TRAVELLERS</b>'+esc(guests)+'</span></div>'+(data.priceVisible&&data.priceLabel?'<div class="published-price-wrap"><span>PACKAGE PRICE</span><strong>'+esc(data.priceLabel)+'</strong><small>Per person · confirm inclusions and availability</small></div>':"")+'<a class="published-primary-cta" href="#trip-itinerary">Explore the itinerary <span aria-hidden="true">↓</span></a></div><div class="published-hero-art"><img src="'+esc(config.image)+'" alt="'+esc(data.destination)+' group getaway" fetchpriority="high"><span class="published-image-caption">'+esc(data.destination)+' · '+esc(config.kind)+'</span></div></section>';
 const nav='<nav class="published-day-nav" aria-label="Jump to a trip day"><span>YOUR TRIP</span>'+days.map((d,i)=>'<a href="#trip-day-'+i+'">DAY '+(i+1)+'</a>').join("")+'</nav>';
 const itinerary='<section class="published-itinerary" id="trip-itinerary"><div class="published-section-heading"><div><p class="published-section-kicker">THE PLAN</p><h2>Make memories, not spreadsheets.</h2></div><p>Here’s how your days unfold. Times are indicative and may shift with local conditions.</p></div>'+days.map((day,i)=>'<article class="published-day" id="trip-day-'+i+'"><div class="published-day-marker"><span>0'+(i+1)+'</span><i></i></div><div class="published-day-body"><header class="published-day-heading"><div><p class="published-day-date">'+esc(day.label)+' <span>·</span> '+esc(day.date)+'</p><h3>'+esc(day.title)+'</h3></div><span class="published-stop-count">'+(day.items||[]).length+' EXPERIENCES</span></header><div class="published-stops">'+(day.items||[]).map((item,j)=>'<div class="published-stop"><div class="published-stop-time">'+esc(item.time)+'</div><div class="published-stop-copy"><span class="published-stop-index">'+String(j+1).padStart(2,"0")+'</span><div><h4>'+esc(item.name)+'</h4><p>'+esc(item.detail)+'</p></div></div></div>').join("")+'</div></div></article>').join("")+'</section>';
 const notes=data.notes?.length?'<section class="published-notes"><div><p class="published-section-kicker">GOOD TO KNOW</p><h2>A few helpful notes</h2></div><ul>'+data.notes.map(n=>'<li>'+esc(n)+'</li>').join("")+'</ul></section>':"";
 const actions='<section class="published-endcap"><div><p class="published-section-kicker">READY WHEN YOU ARE</p><h2>Keep this trip close.</h2><p>Save a copy of the itinerary to share with your travel group.</p></div><div class="published-actions"><button type="button" id="print-trip">Download PDF <span>↓</span></button><a class="secondary" href="group-trips.html">Explore other Travlzies</a></div></section>';
 root.innerHTML=hero+nav+itinerary+notes+actions+'<div class="published-mobile-action"><button type="button" id="mobile-print">Download PDF</button></div>';
 const print=()=>window.print();document.getElementById("print-trip").addEventListener("click",print);document.getElementById("mobile-print").addEventListener("click",print);
}
async function load(){
 const config=trips[slug];if(!config){root.innerHTML='<div class="published-error"><h1>Trip not found</h1><p>This published trip link may have changed. Please return to Travlzies.</p></div>';return;}
 try{const response=await fetch(config.file,{cache:"no-cache"});if(!response.ok)throw Error("missing");const data=await response.json();if(data.slug!==slug||data.frozen!==true||data.status!=="published")throw Error("not published");document.title=data.title+" — Travlzi";render(data,config);}
 catch{root.innerHTML='<div class="published-error"><h1>Trip temporarily unavailable</h1><p>Please return to Travlzies and try again.</p></div>';}
}
document.getElementById("year").textContent=new Date().getFullYear();load();
})();