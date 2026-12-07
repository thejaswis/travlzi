(() => {
  const slugify = value => String(value || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const params = new URLSearchParams(location.search);
  const requested = slugify(params.get("destination"));
  const host = document.getElementById("destination-content");
  const safe = value => String(value || "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const highlights = {
    tokyo:["Neighbourhood hopping","Traditional meets futuristic","Food worth travelling for"],
    kerala:["Backwater journeys","Tea-country landscapes","Coastal food and culture"],
    bali:["Terraced green landscapes","Temples and arts","Beaches and waterfalls"],
    "swiss-alps":["Panoramic mountain railways","Alpine villages","Lakeside walks"]
  };
  function makeCard(label,title,copy){const article=document.createElement("article");article.className="destination-fact-card";article.innerHTML="<small>"+safe(label)+"</small><h3>"+safe(title)+"</h3><p>"+safe(copy)+"</p>";return article;}
  async function init(){
    try{
      const response=await fetch("destinations.html",{cache:"no-cache"});
      if(!response.ok)throw new Error("Destination directory unavailable");
      const markup=await response.text();
      const doc=new DOMParser().parseFromString(markup,"text/html");
      const cards=[...doc.querySelectorAll(".explore-card")];
      const card=cards.find(item=>slugify(item.querySelector("h3")?.textContent)===requested);
      if(!card)throw new Error("Destination not found");
      const name=card.querySelector("h3")?.textContent.trim()||"Destination";
      const country=card.querySelector(".place-country")?.textContent.trim()||"Around the world";
      const description=card.querySelector(".explore-card-body>p")?.textContent.trim()||"Discover the character, culture and experiences that make this place special.";
      const fact=card.querySelector(".fact")?.innerText.replace(/^A little-known detail\s*/i,"").trim()||"Every destination has a story waiting to be discovered.";
      const photo=card.querySelector("img")?.getAttribute("src")||"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=85";
      const choices=highlights[requested]||["Local culture and history","Signature sights and scenery","Food, markets and neighbourhoods"];
      document.title=name+" Travel Guide — Travlzi";
      document.querySelector('meta[name="description"]').content=description;
      const hero=document.createElement("section");hero.className="destination-hero";
      const img=document.createElement("img");img.src=photo;img.alt="A view of "+name;img.onerror=()=>{img.onerror=null;img.src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=85";};
      const copy=document.createElement("div");copy.className="destination-hero-copy";
      const kicker=document.createElement("p");kicker.className="destination-kicker";kicker.textContent=country+" · A PLACE TO EXPLORE";
      const title=document.createElement("h1");title.textContent=name+", ";const em=document.createElement("em");em.textContent="your next story.";title.append(em);
      const desc=document.createElement("p");desc.textContent=description;copy.append(kicker,title,desc);hero.append(img,copy);
      const section=document.createElement("section");section.className="destination-facts";
      const eyebrow=document.createElement("p");eyebrow.className="eyebrow";eyebrow.textContent="A FEW REASONS TO GO";
      const heading=document.createElement("h2");heading.textContent="A place with its own personality.";
      const intro=document.createElement("p");intro.textContent="Start with the highlights, then leave room for the unexpected. The best discoveries are often the little moments between the big sights.";
      const grid=document.createElement("div");grid.className="destination-fact-grid";
      choices.forEach((item,i)=>grid.append(makeCard("Worth exploring",item, i===0?description:"Build time into your trip to explore at your own pace and discover what makes "+name+" feel unique.")));
      grid.append(makeCard("A little-known detail","Did you know?",fact));
      const note=document.createElement("p");note.textContent="Opening times, local transport, seasonal access and entry prices can change. Check official local information before you travel.";
      section.append(eyebrow,heading,intro,grid,note);
      const cta=document.createElement("section");cta.className="destination-cta";
      const ctaTitle=document.createElement("h2");ctaTitle.textContent="Make "+name+" your next chapter.";
      const ctaText=document.createElement("p");ctaText.textContent="Tell Travlzi your dates, budget and travel style. Start with a flexible plan and make it your own.";
      const link=document.createElement("a");link.className="button button-dark";link.href="planner.html?destination="+encodeURIComponent(name);link.textContent="Plan a trip to "+name+" ↗";
      cta.append(ctaTitle,ctaText,link);host.replaceChildren(hero,section,cta);
    }catch(error){
      const msg=document.createElement("section");msg.className="destination-facts";msg.innerHTML="<h2>We couldn't find that destination just yet.</h2><p>Head back to the destination collection and choose a place to explore.</p><a class='button button-dark' href='destinations.html'>Explore all destinations ↗</a>";host.replaceChildren(msg);
    }
  }
  init();
})();