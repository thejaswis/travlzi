(() => {
  const form = document.getElementById("homepage-trip-search");
  if (!form) return;
  const start = document.getElementById("home-start-date");
  const end = document.getElementById("home-end-date");
  const guestDetails = document.getElementById("home-guest-details");
  const summary = document.getElementById("home-guest-summary");
  const ageFields = document.getElementById("home-child-age-fields");
  const adultsInput = document.getElementById("home-adults");
  const travellersInput = document.getElementById("home-travellers");
  const agesInput = document.getElementById("home-child-ages-value");
  const homePlaceAliases={"bangalore":"Bengaluru","bombay":"Mumbai","madras":"Chennai","calcutta":"Kolkata","mysore":"Mysuru","pondicherry":"Puducherry","cochin":"Kochi","trivandrum":"Thiruvananthapuram","banaras":"Varanasi","benares":"Varanasi","kashi":"Varanasi","ooty":"Ooty","udhagamandalam":"Ooty","gurgaon":"Gurugram","calicut":"Kozhikode","alleppey":"Alappuzha","trichur":"Thrissur","new delhi":"Delhi","dilli":"Delhi","new york":"New York City","nyc":"New York City","kl":"Kuala Lumpur","hk":"Hong Kong","agatti":"Agatti Island"};
  const canonicalHomePlace=value=>{const raw=String(value||"").trim().replace(/\s+/g," ");return homePlaceAliases[raw.toLowerCase()]||raw;};
  function bindHomePlaceSuggestions(inputName,listId){
    const input=form.querySelector('input[name="'+inputName+'"]'),list=document.getElementById(listId);if(!input||!list)return;
    const names=Array.from(new Set(["Kerala","Jaipur","Mysuru","Varanasi","Goa","Udaipur","Rishikesh","Darjeeling","Puducherry","Bengaluru","Mumbai","Delhi","Agra","Jodhpur","Jaisalmer","Amritsar","Shimla","Manali","Srinagar","Leh","Kolkata","Gangtok","Hyderabad","Chennai","Agatti Island","Kyoto","Bali","Interlaken","Paris","Rome","Istanbul","Cairo","Cape Town","Singapore","New York City","Inverness","London","Barcelona","Amsterdam","Prague","Vienna","Dubai","Bangkok","Kuala Lumpur","Tokyo","Seoul","Hong Kong","San Francisco","Los Angeles","Sydney"].concat((window.TRAVLZI_DESTINATION_CATALOGUE||[]).map(item=>item.name))));list.replaceChildren();
    const update=()=>{
      const query=input.value.trim().toLowerCase();list.replaceChildren();if(query.length<2)return;
      const matches=names.filter(name=>name.toLowerCase().includes(query));
      const aliasMatches=Object.entries(homePlaceAliases).filter(([alias,canonical])=>alias.includes(query)&&names.some(name=>name.toLowerCase()===canonical.toLowerCase()));
      const options=[...matches.map(name=>({value:name,label:""})),...aliasMatches.map(([alias,canonical])=>({value:alias,label:canonical+" · alternate name"}))];
      const seen=new Set();options.sort((a,b)=>(a.value.toLowerCase().startsWith(query)?0:1)-(b.value.toLowerCase().startsWith(query)?0:1)||a.label.localeCompare(b.label)||a.value.localeCompare(b.value)).filter(option=>{const key=option.value.toLowerCase();if(seen.has(key))return false;seen.add(key);return true;}).slice(0,8).forEach(item=>{const option=document.createElement("option");option.value=item.value;if(item.label)option.label=item.label;list.append(option);});
    };
    input.addEventListener("focus",update);input.addEventListener("input",update);
    input.addEventListener("change",()=>{input.value=canonicalHomePlace(input.value);update();});
    input.addEventListener("blur",()=>{input.value=canonicalHomePlace(input.value);});
  }
  bindHomePlaceSuggestions("origin","home-origin-options");
  bindHomePlaceSuggestions("destination","home-destination-options");
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  start.min = localToday; end.min = localToday;
  let adults = 2, childAges = [];
  function ageOptions(selected) { return Array.from({length:18},(_,age)=>'<option value="'+age+'"'+(age===selected?' selected':'')+'>'+(age===0?'Under 1':age+' years')+'</option>').join(""); }
  function syncParty() {
    const children = childAges.length;
    document.getElementById("home-adults-count").textContent=String(adults);
    document.getElementById("home-children-count").textContent=String(children);
    document.querySelectorAll("[data-home-adjust]").forEach(button=>{
      const kind=button.dataset.homeAdjust,step=Number(button.dataset.step);
      button.disabled=kind==="adults"?(adults+step<1||adults+children+step>999):(children+step<0||children+step>998||adults+children+step>999);
    });
    summary.textContent=adults+" adult"+(adults===1?"":"s")+(children?" · "+children+" child"+(children===1?"":"ren"):"");
    adultsInput.value=String(adults);travellersInput.value=String(adults+children);agesInput.value=childAges.join(",");
    ageFields.innerHTML=childAges.map((age,index)=>'<label class="guest-child-age"><span>Child '+(index+1)+' age</span><select data-home-child-age="'+index+'" aria-label="Child '+(index+1)+' age">'+ageOptions(age)+'</select></label>').join("");
  }
  guestDetails.addEventListener("click",event=>{
    const done=event.target.closest("[data-home-guest-done]");if(done){event.preventDefault();guestDetails.open=false;return;}
    const button=event.target.closest("[data-home-adjust]");if(!button)return;event.preventDefault();
    const kind=button.dataset.homeAdjust,step=Number(button.dataset.step);
    if(kind==="adults")adults=Math.max(1,Math.min(999,adults+step));
    else if(childAges.length+step>=0&&childAges.length+step<=8&&adults+childAges.length+step<=999){if(step>0)childAges.push(8);else childAges.pop();}
    syncParty();
  });
  guestDetails.addEventListener("change",event=>{
    if(!event.target.matches("[data-home-child-age]"))return;
    childAges[Number(event.target.dataset.homeChildAge)]=Number(event.target.value);agesInput.value=childAges.join(",");
  });
  start.addEventListener("change",()=>{end.min=start.value||localToday;if(end.value&&start.value&&end.value<start.value)end.value="";});
  form.addEventListener("submit",event=>{
    if((start.value&&!end.value)||(!start.value&&end.value)){event.preventDefault();alert("Choose both trip dates, or leave both empty for now.");(start.value?end:start).focus();return;}
    if(start.value&&end.value&&end.value<start.value){event.preventDefault();alert("Your end date must be on or after your start date.");end.focus();return;}
    const origin=form.querySelector('input[name="origin"]'),destination=form.querySelector('input[name="destination"]');
    if(origin)origin.value=canonicalHomePlace(origin.value);if(destination)destination.value=canonicalHomePlace(destination.value);
    syncParty();
  });
  syncParty();
  // Open the browser date picker from anywhere inside the date field.
  // pointerdown preserves the user's activation so showPicker() is allowed.
  document.addEventListener("pointerdown",event=>{
    const field=event.target.closest(".home-search-field");
    const dateInput=event.target.matches('input[type="date"]')?event.target:field?.querySelector('input[type="date"]');
    if(!dateInput)return;
    try{if(typeof dateInput.showPicker==="function")dateInput.showPicker();else dateInput.focus();}catch(error){dateInput.focus();}
  },true);
  document.addEventListener("click",event=>{if(!guestDetails.contains(event.target))guestDetails.open=false;});
  document.addEventListener("keydown",event=>{if(event.key==="Escape")guestDetails.open=false;});
})()
