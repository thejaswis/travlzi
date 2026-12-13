const {
  DynamoDBClient, GetItemCommand, UpdateItemCommand, QueryCommand,
  PutItemCommand, DeleteItemCommand
} = require("@aws-sdk/client-dynamodb");
const { randomUUID } = require("node:crypto");

const ddb = new DynamoDBClient({});
const tableName = process.env.USER_DATA_TABLE;
const json = (statusCode, body) => ({
  statusCode,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  body: JSON.stringify(body),
});
const av = value => {
  if (value === null || value === undefined) return { NULL: true };
  if (typeof value === "string") return { S: value };
  if (typeof value === "number") return { N: String(value) };
  if (typeof value === "boolean") return { BOOL: value };
  if (Array.isArray(value)) return { L: value.map(av) };
  if (typeof value === "object") return { M: Object.fromEntries(Object.entries(value).map(([k,v]) => [k,av(v)])) };
  return { S: String(value) };
};
const marshall = value => Object.fromEntries(Object.entries(value).map(([k,v]) => [k,av(v)]));
const uv = value => {
  if ("S" in value) return value.S;
  if ("N" in value) return Number(value.N);
  if ("BOOL" in value) return value.BOOL;
  if ("NULL" in value) return null;
  if ("L" in value) return value.L.map(uv);
  if ("M" in value) return unmarshall(value.M);
  return undefined;
};
const unmarshall = value => Object.fromEntries(Object.entries(value || {}).map(([k,v]) => [k,uv(v)]));

function isRealDate(value) {
  if (typeof value !== "string" || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validRequest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  if (typeof input.destination !== "string" || !input.destination.trim() || input.destination.length > 120) return false;
  if (typeof input.origin !== "string" || input.origin.length > 120) return false;
  if (!isRealDate(input.startDate) || !isRealDate(input.endDate)) return false;
  if (!Number.isInteger(input.travellers) || input.travellers < 1 || input.travellers > 20) return false;
  if (typeof input.style !== "string" || input.style.length > 40) return false;
  if (input.interests !== undefined && (typeof input.interests !== "string" || input.interests.length > 500)) return false;
  if (input.candidatePlaces !== undefined && (!Array.isArray(input.candidatePlaces) || input.candidatePlaces.length > 40)) return false;
  if (input.roomSharing !== undefined && (!Number.isInteger(input.roomSharing) || input.roomSharing < 1 || input.roomSharing > 4)) return false;
  if (input.budgetTier !== undefined && !["economy","premium","luxury"].includes(input.budgetTier)) return false;
  if (!Number.isFinite(input.budgetPerPerson) || input.budgetPerPerson < 0 || input.budgetPerPerson > 100000000) return false;
  if (input.budgetMinPerPerson !== undefined && (!Number.isFinite(input.budgetMinPerPerson) || input.budgetMinPerPerson < 0 || input.budgetMinPerPerson > input.budgetPerPerson)) return false;
  const days = (Date.parse(input.endDate + "T00:00:00Z") - Date.parse(input.startDate + "T00:00:00Z")) / 86400000;
  return days >= 0 && days <= 30;
}
// Indicative 2026 mid-range daily costs per person in INR.
// Includes accommodation (shared double occupancy), meals, local transport and
// ordinary sightseeing. Excludes international/intercity travel, visas and flights.
// These are planning averages, not live quotes; review periodically.
const DESTINATION_DAILY_COSTS_INR = {
  "kerala": 4200, "kochi": 4200, "thiruvananthapuram": 4200, "alappuzha": 4000, "kozhikode": 3800, "thrissur": 3600, "ooty": 4800, "gurugram": 4800, "mysuru": 3300, "mysore": 3300,
  "varanasi": 3500, "goa": 5200, "udaipur": 4400, "rishikesh": 3600,
  "darjeeling": 3900, "puducherry": 4000, "pondicherry": 4000,
  "bengaluru": 4300, "mumbai": 5800, "delhi": 4800, "agra": 3700,
  "jodhpur": 3900, "jaisalmer": 4500, "amritsar": 3500, "shimla": 4600,
  "manali": 4800, "srinagar": 5200, "leh": 6000, "kolkata": 3800,
  "gangtok": 4300, "hyderabad": 4100, "chennai": 4200, "agatti island": 7500,
  "kyoto": 13500, "bali": 8500, "interlaken": 19000, "paris": 18000,
  "rome": 15500, "istanbul": 9500, "cairo": 7500, "cape town": 12500,
  "singapore": 16500, "new york city": 25000, "new york": 25000,
  "inverness": 15000, "london": 21000, "barcelona": 14500,
  "amsterdam": 17500, "prague": 11500, "vienna": 14500, "dubai": 15500,
  "bangkok": 8500, "kuala lumpur": 8000, "tokyo": 14500,
  "seoul": 13500, "hong kong": 16000, "san francisco": 24500,
  "los angeles": 21500, "sydney": 19500
};
const PLACE_ALIASES = {
  "bangalore":"bengaluru","bombay":"mumbai","madras":"chennai","calcutta":"kolkata",
  "mysore":"mysuru","pondicherry":"puducherry","cochin":"kochi","trivandrum":"thiruvananthapuram",
  "banaras":"varanasi","benares":"varanasi","kashi":"varanasi","ooty":"ooty","udhagamandalam":"ooty",
  "gurgaon":"gurugram","calicut":"kozhikode","alleppey":"alappuzha","trichur":"thrissur",
  "new delhi":"delhi","dilli":"delhi","new york":"new york city","nyc":"new york city",
  "kl":"kuala lumpur","hk":"hong kong","agatti":"agatti island"
};
function canonicalPlaceKey(name) {
  const key=String(name||"").trim().toLowerCase().replace(/\\s+/g," ");
  return PLACE_ALIASES[key]||key;
}
function destinationCostFor(name) {
  const key = canonicalPlaceKey(name);
  if (DESTINATION_DAILY_COSTS_INR[key]) return DESTINATION_DAILY_COSTS_INR[key];
  const aliases = { "mysuru, india": "mysuru", "mysore, india": "mysuru", "agatti": "agatti island", "new york, usa": "new york city" };
  return DESTINATION_DAILY_COSTS_INR[aliases[key]] || null;
}
const DESTINATION_FLIGHT_RANGES_INR = {
  // Indicative return economy fares from a major Indian gateway, not a live route quote.
  domestic: [4500, 12000], island: [10000, 24000],
  southeastAsia: [18000, 36000], eastAsia: [28000, 52000],
  middleEast: [22000, 45000], cairo: [32000, 58000],
  europe: [42000, 80000], africa: [50000, 95000],
  northAmerica: [70000, 125000], oceania: [55000, 100000]
};
const DESTINATION_FLIGHT_BANDS = {
  "agatti island":"island",
  "bali":"southeastAsia","singapore":"southeastAsia","bangkok":"southeastAsia","kuala lumpur":"southeastAsia",
  "kyoto":"eastAsia","tokyo":"eastAsia","seoul":"eastAsia","hong kong":"eastAsia",
  "dubai":"middleEast","istanbul":"middleEast","cairo":"cairo",
  "cape town":"africa",
  "new york city":"northAmerica","new york":"northAmerica","san francisco":"northAmerica","los angeles":"northAmerica",
  "sydney":"oceania"
};
// Curated airport access directory. "flight" means the destination has a known commercial airport;
 // "surface" identifies a practical gateway where the final leg is normally by road/rail.
 // Airport access is destination-level guidance, not a claim that a direct flight operates from the chosen origin.
const DESTINATION_AIRPORT_ACCESS = {
  goa:{mode:"flight",code:"GOI",name:"Manohar International Airport / Goa International Airport",city:"Goa"},
  kerala:{mode:"flight",code:"COK",name:"Cochin International Airport",city:"Kochi"},
  kochi:{mode:"flight",code:"COK",name:"Cochin International Airport",city:"Kochi"},
  thiruvananthapuram:{mode:"flight",code:"TRV",name:"Thiruvananthapuram International Airport",city:"Thiruvananthapuram"},
  kozhikode:{mode:"flight",code:"CCJ",name:"Calicut International Airport",city:"Kozhikode"},
  alappuzha:{mode:"surface",code:"COK",name:"Cochin International Airport",city:"Kochi",note:"Continue to Alappuzha by road or rail."},
  gurugram:{mode:"surface",code:"DEL",name:"Indira Gandhi International Airport",city:"Delhi",note:"Continue to Gurugram by road or metro."},
  ooty:{mode:"surface",code:"CJB",name:"Coimbatore International Airport",city:"Coimbatore",note:"Continue to Ooty by road."},
  pondicherry:{mode:"surface",code:"MAA",name:"Chennai International Airport",city:"Chennai",note:"Continue to Puducherry by road or rail; verify the best connection."},
  "agatti island":{mode:"flight",code:"AGX",name:"Agatti Airport",city:"Agatti",note:"Limited island air service; verify schedules and permits."},
  jaipur:{mode:"flight",code:"JAI",name:"Jaipur International Airport",city:"Jaipur"},
  mysuru:{mode:"surface",code:"BLR",name:"Kempegowda International Airport",city:"Bengaluru",note:"Continue to Mysuru by road or rail; check whether limited Mysuru services operate on your dates."},
  varanasi:{mode:"flight",code:"VNS",name:"Lal Bahadur Shastri International Airport",city:"Varanasi"},
  udaipur:{mode:"flight",code:"UDR",name:"Maharana Pratap Airport",city:"Udaipur"},
  rishikesh:{mode:"surface",code:"DED",name:"Dehradun Airport",city:"Dehradun",note:"Continue to Rishikesh by road."},
  darjeeling:{mode:"surface",code:"IXB",name:"Bagdogra Airport",city:"Bagdogra",note:"Continue to Darjeeling by road."},
  bengaluru:{mode:"flight",code:"BLR",name:"Kempegowda International Airport",city:"Bengaluru"},
  mumbai:{mode:"flight",code:"BOM",name:"Chhatrapati Shivaji Maharaj International Airport",city:"Mumbai"},
  delhi:{mode:"flight",code:"DEL",name:"Indira Gandhi International Airport",city:"Delhi"},
  agra:{mode:"surface",code:"DEL",name:"Indira Gandhi International Airport",city:"Delhi",note:"Consider rail or road from Delhi; verify any limited Agra flight service separately."},
  jodhpur:{mode:"flight",code:"JDH",name:"Jodhpur Airport",city:"Jodhpur"},
  jaisalmer:{mode:"flight",code:"JSA",name:"Jaisalmer Airport",city:"Jaisalmer",note:"Seasonal or limited services; confirm availability."},
  amritsar:{mode:"flight",code:"ATQ",name:"Sri Guru Ram Dass Jee International Airport",city:"Amritsar"},
  shimla:{mode:"surface",code:"IXC",name:"Shaheed Bhagat Singh International Airport",city:"Chandigarh",note:"Continue to Shimla by road; limited Shimla air service may not operate."},
  manali:{mode:"surface",code:"KUU",name:"Bhuntar Airport",city:"Kullu",note:"Limited services; Chandigarh is an alternative gateway with a longer road transfer."},
  srinagar:{mode:"flight",code:"SXR",name:"Sheikh ul-Alam International Airport",city:"Srinagar"},
  leh:{mode:"flight",code:"IXL",name:"Kushok Bakula Rimpochee Airport",city:"Leh"},
  kolkata:{mode:"flight",code:"CCU",name:"Netaji Subhas Chandra Bose International Airport",city:"Kolkata"},
  gangtok:{mode:"surface",code:"IXB",name:"Bagdogra Airport",city:"Bagdogra",note:"Continue to Gangtok by road; verify local permits and transfer conditions."},
  hyderabad:{mode:"flight",code:"HYD",name:"Rajiv Gandhi International Airport",city:"Hyderabad"},
  chennai:{mode:"flight",code:"MAA",name:"Chennai International Airport",city:"Chennai"},
  bali:{mode:"flight",code:"DPS",name:"I Gusti Ngurah Rai International Airport",city:"Denpasar"},
  singapore:{mode:"flight",code:"SIN",name:"Singapore Changi Airport",city:"Singapore"},
  bangkok:{mode:"flight",code:"BKK",name:"Suvarnabhumi Airport",city:"Bangkok"},
  "kuala lumpur":{mode:"flight",code:"KUL",name:"Kuala Lumpur International Airport",city:"Kuala Lumpur"},
  dubai:{mode:"flight",code:"DXB",name:"Dubai International Airport",city:"Dubai"},
  kyoto:{mode:"surface",code:"KIX",name:"Kansai International Airport",city:"Osaka",note:"Continue to Kyoto by rail."},
  tokyo:{mode:"flight",code:"HND",name:"Haneda Airport",city:"Tokyo"},
  seoul:{mode:"flight",code:"ICN",name:"Incheon International Airport",city:"Seoul"},
  "hong kong":{mode:"flight",code:"HKG",name:"Hong Kong International Airport",city:"Hong Kong"},
  "new york city":{mode:"flight",code:"JFK",name:"John F. Kennedy International Airport",city:"New York"},
  london:{mode:"flight",code:"LHR",name:"Heathrow Airport",city:"London"},
  barcelona:{mode:"flight",code:"BCN",name:"Barcelona–El Prat Airport",city:"Barcelona"},
  amsterdam:{mode:"flight",code:"AMS",name:"Amsterdam Airport Schiphol",city:"Amsterdam"},
  prague:{mode:"flight",code:"PRG",name:"Václav Havel Airport Prague",city:"Prague"},
  vienna:{mode:"flight",code:"VIE",name:"Vienna International Airport",city:"Vienna"},
  "san francisco":{mode:"flight",code:"SFO",name:"San Francisco International Airport",city:"San Francisco"},
  "los angeles":{mode:"flight",code:"LAX",name:"Los Angeles International Airport",city:"Los Angeles"},
  sydney:{mode:"flight",code:"SYD",name:"Sydney Kingsford Smith Airport",city:"Sydney"},
  paris:{mode:"flight",code:"CDG",name:"Charles de Gaulle Airport",city:"Paris"},
  rome:{mode:"flight",code:"FCO",name:"Leonardo da Vinci–Fiumicino Airport",city:"Rome"},
  istanbul:{mode:"flight",code:"IST",name:"Istanbul Airport",city:"Istanbul"},
  cairo:{mode:"flight",code:"CAI",name:"Cairo International Airport",city:"Cairo"},
  "cape town":{mode:"flight",code:"CPT",name:"Cape Town International Airport",city:"Cape Town"},
  interlaken:{mode:"surface",code:"ZRH",name:"Zurich Airport",city:"Zurich",note:"Continue to Interlaken by rail."},
  inverness:{mode:"flight",code:"INV",name:"Inverness Airport",city:"Inverness"}
};
function airportAccessFor(destination) {
  const key=canonicalPlaceKey(destination);
  const aliases={"puducherry":"pondicherry","mysore":"mysuru","new york":"new york city","agatti":"agatti island"};
  return DESTINATION_AIRPORT_ACCESS[aliases[key]||key]||null;
}
const EUROPE_DESTINATIONS = new Set([
  "interlaken","inverness","london","paris","rome","barcelona","amsterdam","prague","vienna"
]);
function roundHundred(value) { return Math.max(0, Math.round(value / 100) * 100); }
function estimateBudget(input) {
  const nights = Math.max(0, Math.round((Date.parse(input.endDate + "T00:00:00Z") - Date.parse(input.startDate + "T00:00:00Z")) / 86400000));
  const days = nights + 1;
  const travellers = input.travellers;
  const roomSharing = Number.isInteger(input.roomSharing) ? Math.max(1, Math.min(4, input.roomSharing)) : 2;
  const rooms = Math.ceil(travellers / roomSharing);
  const perPersonBudget = input.budgetPerPerson;
  const styleFactor = ({ budget: 0.78, relaxed: 1.12, adventure: 1.08, culture: 1, family: 1.15, balanced: 1 })[input.style] || 1;
  const normalizedKey = canonicalPlaceKey(input.destination);
  const key = ({ "agatti": "agatti island", "new york, usa": "new york city", "mysore, india": "mysuru", "mysuru, india": "mysuru" })[normalizedKey] || normalizedKey;
  const baseDaily = destinationCostFor(input.destination);
  const flightBand = DESTINATION_FLIGHT_BANDS[key] || (EUROPE_DESTINATIONS.has(key) ? "europe" : "domestic");
  const flightRange = DESTINATION_FLIGHT_RANGES_INR[flightBand];
  if (baseDaily === null) {
    return {
      currency: "INR", travellers, days, nights, budgetTier: input.budgetTier||"economy", budgetPerPerson: Math.round(perPersonBudget),
      groupBudget: Math.round(perPersonBudget * travellers),
      destinationEstimate: null, tripEstimate: null,
      pricingType: "planning-estimate",
      disclaimer: "No curated baseline is available for this destination yet. These estimates are not live prices or booking quotes."
    };
  }
  const daily = baseDaily * styleFactor;
  // Existing destination daily baseline is per person and assumes a shared room.
  const hotelPerRoomNight = daily * 0.38 * roomSharing;
  const hotelNightLow = roundHundred(hotelPerRoomNight * 0.82);
  const hotelNightHigh = roundHundred(hotelPerRoomNight * 1.28);
  const hotelGroupLow = hotelNightLow * nights * rooms;
  const hotelGroupHigh = hotelNightHigh * nights * rooms;
  const hotelPerPersonLow = Math.round(hotelGroupLow / travellers);
  const hotelPerPersonHigh = Math.round(hotelGroupHigh / travellers);
  const activitiesDailyLow = roundHundred(daily * 0.20 * 0.75);
  const activitiesDailyHigh = roundHundred(daily * 0.20 * 1.35);
  const mealsDailyLow = roundHundred(daily * 0.27 * 0.85);
  const mealsDailyHigh = roundHundred(daily * 0.27 * 1.2);
  const localDailyLow = roundHundred(daily * 0.15 * 0.8);
  const localDailyHigh = roundHundred(daily * 0.15 * 1.25);
  const flights = { min: flightRange[0], max: flightRange[1] };
  const hotel = { min: hotelPerPersonLow, max: hotelPerPersonHigh };
  const activities = { min: activitiesDailyLow * days, max: activitiesDailyHigh * days };
  const meals = { min: mealsDailyLow * days, max: mealsDailyHigh * days };
  const localTransport = { min: localDailyLow * days, max: localDailyHigh * days };
  const subtotalLow = flights.min + hotel.min + activities.min + meals.min + localTransport.min;
  const subtotalHigh = flights.max + hotel.max + activities.max + meals.max + localTransport.max;
  const buffer = { min: roundHundred(subtotalLow * 0.08), max: roundHundred(subtotalHigh * 0.10) };
  const total = { min: subtotalLow + buffer.min, max: subtotalHigh + buffer.max };
  const estimatedDaily = Math.round(daily);
  const categorySplit = {
    accommodation: roundHundred(estimatedDaily * 0.38),
    food: roundHundred(estimatedDaily * 0.27),
    localTransport: roundHundred(estimatedDaily * 0.15),
    activities: roundHundred(estimatedDaily * 0.20)
  };
  const groupRange = range => ({ min: range.min * travellers, max: range.max * travellers });
  return {
    currency: "INR", travellers, days, nights,
    budgetTier: input.budgetTier||"economy", budgetPerPerson: Math.round(perPersonBudget), groupBudget: Math.round(perPersonBudget * travellers),
    dailyAllowancePerPerson: Math.round(perPersonBudget / days),
    destinationEstimate: {
      destination: input.destination,
      perPersonPerDay: estimatedDaily,
      perPersonForTrip: estimatedDaily * days,
      groupForTrip: estimatedDaily * days * travellers,
      categoryBreakdownPerPersonPerDay: categorySplit,
      basis: "indicative-mid-range",
      includes: ["shared-room accommodation", "food", "local transport", "ordinary sightseeing"],
      excludes: ["visas", "insurance", "premium experiences"]
    },
    tripEstimate: {
      basis: "indicative-planning-range",
      flightOriginBasis: "Return economy airfare from a major Indian gateway; not origin-specific",
      roomSharing, roomsNeeded: rooms,
      flightsReturnPerPerson: flights,
      hotelPerRoomPerNight: { min: hotelNightLow, max: hotelNightHigh },
      hotelPerPersonForTrip: hotel,
      activitiesPerPersonForTrip: activities,
      mealsPerPersonForTrip: meals,
      localTransportPerPersonForTrip: localTransport,
      contingencyPerPerson: buffer,
      totalPerPerson: total,
      totalGroup: groupRange(total),
      groupComponents: {
        flightsReturn: groupRange(flights),
        accommodation: groupRange(hotel),
        activities: groupRange(activities),
        meals: groupRange(meals),
        localTransport: groupRange(localTransport),
        contingency: groupRange(buffer)
      }
    },
    suggestedAllocationPerPerson: {
      stay: Math.round(perPersonBudget * 0.35 * styleFactor), transport: Math.round(perPersonBudget * 0.2),
      food: Math.round(perPersonBudget * 0.2 * styleFactor), activities: Math.round(perPersonBudget * 0.15),
      buffer: Math.round(perPersonBudget * 0.1)
    },
    pricingType: "planning-estimate",
    disclaimer: "Indicative INR planning ranges only, not live fares, hotel quotes or booking availability. Flights use a broad return-economy fare from a major Indian gateway. Hotel estimates assume shared rooms; actual prices vary by origin, dates, season, room type, occupancy and booking lead time. Check current prices before booking."
  };
}
function userClaims(event) {
  const claims = event.requestContext?.authorizer?.jwt?.claims;
  return claims?.sub ? { userId: String(claims.sub) } : null;
}
async function cognitoAttributes(event) {
  const auth = event.headers?.authorization || event.headers?.Authorization || "";
  const token = String(auth).replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("Missing access token");
  const response = await fetch("https://cognito-idp." + process.env.AWS_REGION + ".amazonaws.com/", {
    method: "POST",
    headers: { "content-type": "application/x-amz-json-1.1", "x-amz-target": "AWSCognitoIdentityProviderService.GetUser" },
    body: JSON.stringify({ AccessToken: token }),
  });
  if (!response.ok) throw new Error("Could not retrieve account attributes");
  const result = await response.json();
  return Object.fromEntries((result.UserAttributes || []).map(a => [a.Name, a.Value]));
}


function dateAt(startDate, offset) {
  return new Date(Date.parse(startDate + "T00:00:00.000Z") + offset * 86400000).toISOString().slice(0, 10);
}
function boundedText(value, maxLength, fallback = "") {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : fallback;
}
const ALLOWED_PLACE_CATEGORIES = new Set(["Attraction", "Food", "Nature", "Culture"]);
function sanitizeCandidatePlaces(raw) {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set();
  const seenNames = new Set();
  return raw.slice(0, 40).map(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const id = boundedText(item.id, 64);
    const name = boundedText(item.name, 90);
    const category = ALLOWED_PLACE_CATEGORIES.has(item.category) ? item.category : "Attraction";
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    if (!/^[a-z0-9-]{1,64}$/.test(id) || !name || item.lat === null || item.lat === undefined || item.lon === null || item.lon === undefined ||
        !Number.isFinite(lat) || lat < -90 || lat > 90 ||
        !Number.isFinite(lon) || lon < -180 || lon > 180) return null;
    const nameKey = name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (seenIds.has(id) || seenNames.has(nameKey)) return null;
    seenIds.add(id);
    seenNames.add(nameKey);
    const rawCost = Number(item.cost);
    return {
      id, name, category, lat, lon,
      note: boundedText(item.note, 120, "Check current access and opening details before visiting."),
      cost: Number.isFinite(rawCost) ? Math.max(0, Math.min(100000, Math.round(rawCost))) : 0,
      costKnown: item.costKnown === true
    };
  }).filter(Boolean);
}
function generateItinerary(input) {
  const dayCount = Math.max(1, Math.round((Date.parse(input.endDate + "T00:00:00Z") - Date.parse(input.startDate + "T00:00:00Z")) / 86400000) + 1);
  const places = sanitizeCandidatePlaces(input.candidatePlaces);
  if (!places.length) throw new Error("No grounded place candidates were supplied");
  const party = ["kids","parents","multigen","couple","friends","solo"].includes(input.travelParty) ? input.travelParty : "mixed";
  const interests = boundedText(input.interests, 500, "").toLowerCase().split(/[,\s]+/).filter(Boolean);
  const style = boundedText(input.style, 40, "balanced").toLowerCase();
  const pace = party === "kids" ? {maxStops:4, minutes:390} :
    party === "parents" || party === "multigen" ? {maxStops:4, minutes:390} :
    party === "couple" ? {maxStops:4, minutes:450} :
    {maxStops:4, minutes:480};
  const travelDay = Boolean(input.origin && canonicalPlaceKey(input.origin) !== canonicalPlaceKey(input.destination));
  const access = airportAccessFor(input.destination);
  const transferMinutes = access ? (access.mode === "surface" ? 180 : 90) : 0;
  const days = Array.from({length:dayCount}, (_,i) => ({
    date: dateAt(input.startDate,i), activities: [], plannedMinutes:0, bufferMinutes:0
  }));
  const radians = n => n * Math.PI / 180;
  const km = (a,b) => {
    if (!Number.isFinite(a.lat) || !Number.isFinite(a.lon) || !Number.isFinite(b.lat) || !Number.isFinite(b.lon)) return 999;
    const dLat=radians(b.lat-a.lat),dLon=radians(b.lon-a.lon);
    const h=Math.sin(dLat/2)**2+Math.cos(radians(a.lat))*Math.cos(radians(b.lat))*Math.sin(dLon/2)**2;
    return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
  };
  const textOf = p => (p.name+" "+p.note+" "+p.category).toLowerCase();
  const score = p => {
    const t=textOf(p); let value=({Attraction:4,Culture:4,Food:3,Nature:4})[p.category]||1;
    if(style==="relaxed") value += /garden|beach|lake|viewpoint|waterfront|park/.test(t)?3:-1;
    if(style==="adventure") value += /trek|hike|trail|waterfall|wildlife|cycling|kayak/.test(t)?5:0;
    if(style==="culture") value += /museum|heritage|temple|palace|fort|historic|market/.test(t)?5:0;
    if(style==="family") value += /zoo|aquarium|park|garden|beach|interactive|museum/.test(t)?4:0;
    if(style==="budget") value += p.costKnown && p.cost===0 ? 2 : -0.5;
    if(interests.some(x=>["foodie","food"].includes(x)) && (p.category==="Food" || /market|street food|cafe|restaurant/.test(t))) value+=5;
    if(interests.some(x=>["trekking","adventure"].includes(x)) && /trek|hike|trail|climb|adventure/.test(t)) value+=6;
    if(interests.some(x=>["culture","heritage"].includes(x)) && (p.category==="Culture" || /heritage|museum|temple|palace|fort/.test(t))) value+=5;
    if(interests.some(x=>["nature","wildlife"].includes(x)) && (p.category==="Nature" || /wildlife|bird|sanctuary|lake|waterfall|forest/.test(t))) value+=5;
    if(interests.some(x=>["beaches","beach"].includes(x)) && /beach|coast|sea|shore/.test(t)) value+=6;
    if(interests.includes("shopping") && /market|shopping|bazaar|mall|craft/.test(t)) value+=5;
    if((party==="kids" || party==="parents" || party==="multigen") && /extreme|strenuous|technical climb|high-altitude/.test(t)) value-=10;
    return value;
  };
  const duration = p => p.category==="Food" ? 60 : p.category==="Nature" ? 90 : p.category==="Culture" ? 90 : 75;
  const ranked = places.map(p=>({...p,_score:score(p),_duration:duration(p)}))
    .sort((a,b)=>b._score-a._score || Number(a.cost||0)-Number(b.cost||0) || a.name.localeCompare(b.name));
  const dayCapacity = i => dayCount===1 ? 0 : (i===0 || i===dayCount-1 ? 210 : pace.minutes);
  const assigned = new Set();
  const dayWork = Array(dayCount).fill(0);
  const daySpend = Array(dayCount).fill(0);
  const totalBudget = Math.max(0,Number(input.budgetPerPerson)||0)*0.4;
  const budgetPerDay = totalBudget/dayCount;
  const centres = [];
  // Seed each day with a different high-quality, geographically separated place.
  if (ranked.length) {
    const first=ranked[0]; centres.push(first);
    while(centres.length<Math.min(dayCount,ranked.length)) {
      let next=null,best=-1;
      ranked.filter(p=>!centres.includes(p)).forEach(p=>{
        const separation=Math.min(...centres.map(seed=>km(p,seed)));
        const value=separation + p._score*0.08;
        if(value>best){best=value;next=p;}
      });
      if(!next)break;centres.push(next);
    }
  }
  centres.forEach((place,index)=>{
    if(index>=dayCount)return;
    const cost=place.costKnown?place.cost:0;
    if(place._duration<=dayCapacity(index) && cost<=totalBudget) {
      days[index].activities.push(place);assigned.add(place.id);
      dayWork[index]+=place._duration;daySpend[index]+=cost;
    }
  });
  // Fill available morning and afternoon capacity. A day may hold 2–4 stops,
  // but never gets filler places just to hit a quota.
  let progress=true;
  while(progress) {
    progress=false;
    for(let i=0;i<dayCount;i++) {
      if(days[i].activities.length>=pace.maxStops)continue;
      const options=ranked.filter(p=>!assigned.has(p.id)).map(p=>{
        const anchor=days[i].activities[0] || centres[i];
        return {p, distance:anchor?km(p,anchor):0};
      }).sort((a,b)=>{
        const aFit=a.p._score-a.distance*0.22;
        const bFit=b.p._score-b.distance*0.22;
        return bFit-aFit;
      });
      const pick=options.find(({p})=>{
        const nextWork=dayWork[i]+p._duration+(days[i].activities.length?30:0);
        const cost=p.costKnown?p.cost:0;
        return nextWork<=dayCapacity(i) && daySpend[i]+cost<=Math.max(budgetPerDay,days[i].activities.length?daySpend[i]:0);
      });
      if(!pick)continue;
      days[i].activities.push(pick.p);assigned.add(pick.p.id);
      dayWork[i]+=pick.p._duration+(days[i].activities.length>1?30:0);
      daySpend[i]+=pick.p.costKnown?pick.p.cost:0;progress=true;
    }
  }
  const formatClock = m => String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
  const makeTransfer = (name,note,time,minutes) => ({
    id:randomUUID(),name,note,category:"Transport",time,durationMinutes:minutes,cost:0,costKnown:false,fixedBlock:true,
    location:access ? access.city : input.destination,day:0
  });
  if (travelDay && access) {
    const gateway=access.name+" ("+access.code+")";
    const noteSuffix=access.mode==="surface"
      ? "This gateway is outside the destination; allow an indicative "+Math.round(transferMinutes/60)+"h onward road/rail transfer. Confirm the actual service and route."
      : "Allow an indicative 90 minutes for airport exit and the local transfer. Confirm your accommodation route and traffic conditions.";
    days[0].activities.unshift(makeTransfer("Arrival: "+gateway+" → "+input.destination,
      "Airport-to-destination transfer. "+noteSuffix,"09:00",transferMinutes));
    const last=days[dayCount-1];
    last.activities.push({...makeTransfer("Pack, check out & return: "+input.destination+" → "+gateway,
      "Keep the afternoon free after lunch from 2 PM for packing, checkout and the return transfer. "+noteSuffix,"14:00",transferMinutes),day:dayCount-1});
  }
  days.forEach((day,index)=>{
    // Order each day's mapped stops by nearest-neighbour distance.
    const transfers=day.activities.filter(a=>a.category==="Transport");
    const mapped=day.activities.filter(a=>a.category!=="Transport");
    const ordered=[];
    if(mapped.length) {
      ordered.push(mapped.splice(0,1)[0]);
      while(mapped.length) {
        const prev=ordered[ordered.length-1];
        let best=0,bestDistance=km(prev,mapped[0]);
        mapped.forEach((p,j)=>{const d=km(prev,p);if(d<bestDistance){best=j;bestDistance=d;}});
        ordered.push(mapped.splice(best,1)[0]);
      }
    }
    const arrival=transfers.find(a=>a.name.startsWith("Arrival:"));
    const departure=transfers.find(a=>a.name.startsWith("Pack, check out & return:"));
    const activities=[];
    if(arrival)activities.push(arrival);
    let clock=index===0?14*60:9*60;
    let previous=null;
    ordered.forEach((p,j)=>{
      if(previous)clock+=km(previous,p)>18?45:25;
      if(clock>=12*60 && clock<13*60+30)clock=13*60+30;
      if(clock>=16*60 && clock<16*60+20)clock=16*60+20;
      p.time=formatClock(clock);p.day=index;p.id=p.id||randomUUID();p.durationMinutes=p._duration;p.location=p.name;
      delete p._duration;delete p._score;
      p.note=p.note+" Check current opening hours, entry conditions and prices before visiting.";
      activities.push(p);clock+=p.durationMinutes;previous=p;
    });
    if(departure)activities.push({...departure,time:"14:00",day:index});
    if(index===0){
      const relaxStart=arrival?Math.min(13*60,9*60+transferMinutes):9*60;
      activities.push({id:randomUUID(),name:"Hotel check-in & relax",note:"Keep the first half of Day 1 free to reach your stay, settle in and relax. Sightseeing begins after 2 PM.",category:"Free time",time:formatClock(relaxStart),durationMinutes:Math.max(60,14*60-relaxStart),cost:0,costKnown:false,day:index,fixedBlock:true});
    }
    if(index===dayCount-1&&!departure){
      activities.push({id:randomUUID(),name:"Pack, check out & head back",note:"Keep the afternoon free after lunch from 2 PM for packing, checkout and your return journey.",category:"Free time",time:"14:00",durationMinutes:240,cost:0,costKnown:false,day:index,fixedBlock:true});
    }
    activities.sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
    day.activities=activities;
    day.plannedMinutes=dayWork[index]+transfers.reduce((sum,a)=>sum+a.durationMinutes,0);
    day.bufferMinutes=Math.max(0,activities.filter(a=>a.category!=="Transport").length-1)*30;
    const count=activities.filter(a=>a.category!=="Transport").length;
    day.planningNote=index===0&&dayCount===1?"One-day trip: arrival and relaxation in the morning; return journey after 2 PM."
      :index===0?"Day 1 · Arrival, hotel check-in and relaxation until 2 PM; sightseeing only in the afternoon."
      :index===dayCount-1?"Last day · Morning activities only; lunch, packing, checkout and return journey from 2 PM."
      :"Full sightseeing day · Morning and afternoon activities with a lunch break.";
  });
  const routeNotes=[];
  if(travelDay && access) routeNotes.push("Airport/gateway transfers are planning allowances, not live traffic or flight-arrival estimates. Confirm your airport, terminal, route and transport before travel.");
  if(travelDay && !access) routeNotes.push("No verified airport gateway is configured for this destination. Travlzi has not invented an airport transfer; confirm the best arrival route.");
  const unused=ranked.filter(p=>!assigned.has(p.id)).slice(0,12).map(p=>({id:p.id,name:p.name,category:p.category,note:p.note,lat:p.lat,lon:p.lon,cost:p.cost,costKnown:p.costKnown}));
  return {
    summary:"A date-aware plan for "+input.destination+" with travel time, meal breaks and nearby places considered.",
    days,
    recommendations:unused,
    routeNotes,
    travelAccess:access?{...access,transferMinutes,estimateOnly:true}:{mode:"unverified",note:"No curated airport gateway is available; verify arrival options."},
    planning:{engine:"deterministic",dayCount,travelDay,placeCount:places.length,scheduledCount:assigned.size,unscheduledCount:unused.length,dayOneSightseeingAfter:"14:00",lastDayFreeAfter:"14:00",afternoonSlots:"enabled"},
    budgetNotes:"Activity costs are indicative where known. Unknown place costs are not guessed; verify current prices before visiting.",
    budget:estimateBudget(input),
    generation:{provider:"Travlzi",model:"deterministic-planner-v2",type:"Rule-based itinerary scheduling; no AI service required"}
  };
}

exports.handler = async function handler(event) {
  const method = event.requestContext?.http?.method;
  const route = event.routeKey || method + " " + (event.rawPath || "");
  if (method === "GET" && event.rawPath === "/health") {
    return json(200, { service: "travlzi-api", status: "ok", accounts: "enabled", plannerEngine: "deterministic-v2" });
  }
  if (route === "POST /api/pricing/estimate") {
    if ((event.body || "").length > 10000) return json(413, { error: "Request body is too large" });
    let payload;
    try { payload = JSON.parse(event.body || ""); } catch { return json(400, { error: "Request body must be valid JSON" }); }
    if (!validRequest(payload)) return json(400, { error: "Invalid pricing request" });
    return json(200, { estimate: estimateBudget(payload) });
  }
  if (route === "POST /api/itinerary") {
    if ((event.body || "").length > 20000) return json(413, { error: "Request body is too large" });
    let payload;
    try { payload = JSON.parse(event.body || ""); } catch { return json(400, { error: "Request body must be valid JSON" }); }
    if (!validRequest(payload)) return json(400, { error: "Invalid itinerary request" });
    if (!sanitizeCandidatePlaces(payload.candidatePlaces).length) {
      return json(422, { error: "Travlzi could not find named, mappable places for this destination. No unverified attractions were added.", code: "NO_GROUNDED_PLACES" });
    }
    try {
      return json(200, await generateItinerary(payload));
    } catch (error) {
      console.error("Deterministic itinerary generation failed:", (error && error.name) || "UnknownError", String((error && error.message) || "No error message").slice(0, 1000));
      return json(503, { error: "Travlzi could not build this itinerary right now. Please try again.", code: "PLANNER_GENERATION_FAILED" });
    }
  }

  const user = userClaims(event);
  if (!user) return json(401, { error: "Authentication required" });

  if (route === "GET /api/profile") {
    const result = await ddb.send(new GetItemCommand({
      TableName: tableName, Key: marshall({ userId: user.userId, recordKey: "PROFILE" }),
    }));
    const attrs = await cognitoAttributes(event);
    const saved = unmarshall(result.Item);
    return json(200, { profile: { ...(saved || { userId: user.userId }), email: attrs.email || "", displayName: saved?.displayName || attrs.name || "" } });
  }

  if (route === "PUT /api/profile") {
    let body;
    try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Invalid JSON" }); }
    if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.displayName !== "string" || !body.displayName.trim()) {
      return json(400, { error: "A display name is required." });
    }
    const attrs = await cognitoAttributes(event);
    const names = { "#displayName": "displayName", "#email": "email", "#updatedAt": "updatedAt" };
    const values = {
      ":displayName": av(body.displayName.trim().slice(0, 80)),
      ":email": av(attrs.email || ""),
      ":updatedAt": av(new Date().toISOString()),
    };
    let expression = "SET #displayName = :displayName, #email = :email, #updatedAt = :updatedAt";
    if (body.preferences && typeof body.preferences === "object" && !Array.isArray(body.preferences)) {
      names["#preferences"] = "preferences";
      values[":preferences"] = av(body.preferences);
      expression += ", #preferences = :preferences";
    }
    const saved = await ddb.send(new UpdateItemCommand({
      TableName: tableName,
      Key: marshall({ userId: user.userId, recordKey: "PROFILE" }),
      UpdateExpression: expression,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    }));
    return json(200, { profile: unmarshall(saved.Attributes) });
  }

  if (route === "GET /api/trips") {
    const result = await ddb.send(new QueryCommand({
      TableName: tableName, KeyConditionExpression: "userId = :userId AND begins_with(recordKey, :prefix)",
      ExpressionAttributeValues: { ":userId": av(user.userId), ":prefix": av("TRIP#") },
      ScanIndexForward: false, Limit: 100,
    }));
    return json(200, { trips: (result.Items || []).map(unmarshall) });
  }

  if (route === "POST /api/trips") {
    if ((event.body || "").length > 25000) return json(413, { error: "Trip is too large" });
    let body;
    try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Invalid JSON" }); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json(400, { error: "Invalid trip" });
    const tripId = randomUUID();
    const trip = {
      userId: user.userId, recordKey: "TRIP#" + tripId, tripId,
      title: typeof body.title === "string" ? body.title.slice(0, 120) : "Saved trip",
      data: body.data || {}, createdAt: new Date().toISOString(),
    };
    await ddb.send(new PutItemCommand({ TableName: tableName, Item: marshall(trip) }));
    return json(201, { trip });
  }

  if (route === "DELETE /api/trips/{tripId}") {
    const tripId = event.pathParameters?.tripId;
    if (typeof tripId !== "string" || !/^[0-9a-f-]{36}$/i.test(tripId)) return json(400, { error: "Invalid trip ID" });
    await ddb.send(new DeleteItemCommand({
      TableName: tableName, Key: marshall({ userId: user.userId, recordKey: "TRIP#" + tripId }),
    }));
    return json(200, { deleted: true });
  }
  return json(404, { error: "Not found" });
};
