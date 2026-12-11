const {
  DynamoDBClient, GetItemCommand, UpdateItemCommand, QueryCommand,
  PutItemCommand, DeleteItemCommand
} = require("@aws-sdk/client-dynamodb");
const { BedrockRuntimeClient, ConverseCommand } = require("@aws-sdk/client-bedrock-runtime");
const { randomUUID } = require("node:crypto");

const ddb = new DynamoDBClient({});
const bedrock = new BedrockRuntimeClient({ region: process.env.AWS_REGION, maxAttempts: 3, retryMode: "adaptive" });
const modelId = process.env.BEDROCK_MODEL_ID || "global.amazon.nova-2-lite-v1:0";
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
  "kerala": 4200, "jaipur": 3900, "mysuru": 3300, "mysore": 3300,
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
function destinationCostFor(name) {
  const key = String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
  if (DESTINATION_DAILY_COSTS_INR[key]) return DESTINATION_DAILY_COSTS_INR[key];
  // Accept a few common city/country variants while keeping unknown destinations explicit.
  const aliases = { "mysuru, india": "mysuru", "mysore, india": "mysore", "agatti": "agatti island", "new york, usa": "new york city" };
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
  const key=String(destination||"").trim().toLowerCase().replace(/\s+/g," ");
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
  const normalizedKey = String(input.destination || "").trim().toLowerCase().replace(/\s+/g, " ");
  const key = ({ "agatti": "agatti island", "new york, usa": "new york city", "mysore, india": "mysore", "mysuru, india": "mysuru" })[normalizedKey] || normalizedKey;
  const baseDaily = destinationCostFor(input.destination);
  const flightBand = DESTINATION_FLIGHT_BANDS[key] || (EUROPE_DESTINATIONS.has(key) ? "europe" : "domestic");
  const flightRange = DESTINATION_FLIGHT_RANGES_INR[flightBand];
  if (baseDaily === null) {
    return {
      currency: "INR", travellers, days, nights, budgetPerPerson: Math.round(perPersonBudget),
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
    budgetPerPerson: Math.round(perPersonBudget), groupBudget: Math.round(perPersonBudget * travellers),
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
    if (!/^[a-z0-9-]{1,64}$/.test(id) || !name ||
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
async function generateItinerary(input) {
  const dayCount = Math.max(1, Math.round((Date.parse(input.endDate + "T00:00:00Z") - Date.parse(input.startDate + "T00:00:00Z")) / 86400000) + 1);
  const candidatePlaces = sanitizeCandidatePlaces(input.candidatePlaces);
  if (!candidatePlaces.length) throw new Error("No grounded place candidates were supplied");
  const request = {
    destination: input.destination.trim(),
    origin: input.origin.trim(),
    startDate: input.startDate,
    endDate: input.endDate,
    travellers: input.travellers,
    budgetRangePerPersonINR: {
      min: Number.isFinite(input.budgetMinPerPerson) ? Math.round(input.budgetMinPerPerson) : 0,
      max: Math.round(input.budgetPerPerson)
    },
    budgetPerPersonINR: Math.round(input.budgetPerPerson),
    travelStyle: input.style,
    interests: boundedText(input.interests, 500, "A balanced mix of local highlights"),
    destinationAccess: airportAccessFor(input.destination),
    placeCatalogue: candidatePlaces.map(({id,name,category,note,lat,lon,cost,costKnown}) => ({id,name,category,note,lat,lon,cost,costKnown}))
  };
  const system = [{
    text: "You are Travlzi's itinerary organiser. You do not research or invent destinations. You MUST build the itinerary only from the supplied placeCatalogue. Return ONLY valid JSON. Every activity must contain a placeId copied exactly from one catalogue entry. Never invent, rename, merge or substitute a place, restaurant, neighbourhood or attraction. Preserve the catalogue's identity and category. Choose fewer meaningful stops when the catalogue, dates or pace do not support a full day. Group geographically close places on the same day using their supplied coordinates. Keep the plan realistic for the supplied dates, group size, interests and budget; include meal/rest gaps and a light arrival/departure day where appropriate. Do not claim live opening hours, availability, prices, fares, weather, closures or booking status. Avoid unsafe or age-inappropriate suggestions. If a detail may change, tell the traveller to verify it."
  }];
  const userPrompt = "Organise a grounded day-by-day itinerary for this request: " + JSON.stringify(request) +
    ". Return exactly these top-level keys: summary (string), days (array), budgetNotes (string). " +
    "The days array must contain exactly " + dayCount + " items, one for each date from " + input.startDate + " through " + input.endDate + ". " +
    "Each day must have date (YYYY-MM-DD) and activities (array of 1 to 3 objects; choose the number that genuinely fits the day, destination, traveller group and pace; never add filler). " +
    "Each activity must contain placeId (exact catalogue id), durationMinutes (integer), and a short practical note. The backend will order stops by geographic proximity and assign planning time blocks; do not invent travel times. Do not return activity names, coordinates, categories, costs or locations: the backend attaches those from the catalogue. " +
    "Select only places that suit the traveller group's interests, budget and trip length. For children, parents and mixed-age groups, favour accessible pacing and suitable experiences. " +
    "Use the supplied latitude and longitude to keep each day's stops geographically close. Avoid assigning distant places to the same day. Keep the first and last day lighter if travel/check-in/check-out is likely. Allow time for meals, breaks and local travel. " +
    "Use only the supplied destinationAccess for airport/gateway context. Do not invent airports or create airport transfers; the backend handles those. " +
    "Treat catalogue costs as indicative only. For unknown costs, do not guess: the backend will mark them as unpriced. Keep the activity plan compatible with the per-person budget range of INR " + (Number.isFinite(input.budgetMinPerPerson) ? Math.round(input.budgetMinPerPerson) : 0) + " to INR " + Math.round(input.budgetPerPerson) + ".";
  const response = await bedrock.send(new ConverseCommand({
    modelId,
    system,
    messages: [{ role: "user", content: [{ text: userPrompt }] }],
    inferenceConfig: { maxTokens: 2600, temperature: 0.35 }
  }));
  const output = response.output || {};
  const message = output.message || {};
  const content = message.content || [];
  const text = content.map(block => block.text || "").join("").trim();
  const fence = String.fromCharCode(96).repeat(3);
  const cleaned = text.startsWith(fence) ? text.slice(text.indexOf("\n") + 1).replace(new RegExp("\\n" + fence + "$"), "") : text;
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first < 0 || last <= first) throw new Error("Model response was not valid JSON");
  const plan = JSON.parse(cleaned.slice(first, last + 1));
  if (!Array.isArray(plan.days) || plan.days.length !== dayCount) throw new Error("Model returned an incomplete itinerary");
  const candidateById = new Map(candidatePlaces.map(place => [place.id, place]));
  const usedPlaceIds = new Set();
  const selectedActivities = plan.days.flatMap(day => {
    const activities = Array.isArray(day.activities) ? day.activities : [];
    if (!activities.length || activities.length > 3) throw new Error("Model returned an empty or overcrowded day");
    return activities.map(activity => {
      const placeId = boundedText(activity.placeId, 64);
      const place = candidateById.get(placeId);
      if (!place) throw new Error("Model selected a place outside the supplied destination catalogue");
      if (usedPlaceIds.has(placeId)) throw new Error("Model repeated a place in the itinerary");
      usedPlaceIds.add(placeId);
      const rawDuration = Number(activity.durationMinutes);
      const durationMinutes = Number.isFinite(rawDuration) ? Math.max(30, Math.min(240, Math.round(rawDuration / 15) * 15)) : 90;
      return {
        id: randomUUID(), placeId, name: place.name,
        note: boundedText(activity.note, 220, place.note),
        category: place.category, time: "09:00", durationMinutes,
        cost: place.costKnown ? place.cost : 0, costKnown: place.costKnown,
        location: place.name, lat: place.lat, lon: place.lon
      };
    });
  });
  if (selectedActivities.length < dayCount) throw new Error("The selected place catalogue is too small to make a useful plan for every date");
  // The model selects suitable experiences; this deterministic scheduler decides which
  // date they belong to. It balances estimated workload while keeping nearby places together.
  const days = Array.from({ length: dayCount }, (_, index) => ({
    date: dateAt(input.startDate, index), activities: []
  }));
  const travelDay = Boolean(input.origin && input.origin.trim().toLowerCase() !== input.destination.trim().toLowerCase());
  const dayCapacity = index => dayCount === 1 ? 390 : (travelDay && (index === 0 || index === dayCount - 1) ? 270 : 390);
  const radians = value => value * Math.PI / 180;
  const straightLineKm = (a, b) => {
    const dLat = radians(b.lat - a.lat), dLon = radians(b.lon - a.lon);
    const lat1 = radians(a.lat), lat2 = radians(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  };
  const centroid = activities => ({
    lat: activities.reduce((sum, item) => sum + item.lat, 0) / activities.length,
    lon: activities.reduce((sum, item) => sum + item.lon, 0) / activities.length
  });
  const workload = activities => activities.reduce((sum, item) => sum + item.durationMinutes, 0)
    + Math.max(0, activities.length - 1) * 45
    + (activities.length > 1 ? 60 : 0);
  // Seed each date with a geographically distinct anchor, then balance remaining
  // stops by workload first and distance to that day's cluster second.
  const unassigned = selectedActivities.slice();
  const firstSeed = unassigned.reduce((best, item, index, list) =>
    item.durationMinutes > list[best].durationMinutes ? index : best, 0);
  days[0].activities.push(unassigned.splice(firstSeed, 1)[0]);
  while (days.some(day => !day.activities.length) && unassigned.length) {
    let bestIndex = 0, bestSpread = -1;
    unassigned.forEach((item, index) => {
      const nearestSeed = Math.min(...days.filter(day => day.activities.length)
        .map(day => straightLineKm(item, day.activities[0])));
      const spread = nearestSeed + item.durationMinutes / 10000;
      if (spread > bestSpread) { bestSpread = spread; bestIndex = index; }
    });
    const emptyDay = days.find(day => !day.activities.length);
    emptyDay.activities.push(unassigned.splice(bestIndex, 1)[0]);
  }
  unassigned.sort((a, b) => b.durationMinutes - a.durationMinutes || a.name.localeCompare(b.name));
  unassigned.forEach(activity => {
    let bestDay = -1, bestScore = Infinity;
    days.forEach((day, index) => {
      if (day.activities.length >= 3) return;
      const projected = workload(day.activities.concat(activity));
      const capacity = dayCapacity(index);
      // Never exceed the day budget just to fit another attraction. Unscheduled
      // selections remain in the place library so the traveller can add them later.
      if (projected > capacity) return;
      const centre = centroid(day.activities);
      const distancePenalty = straightLineKm(activity, centre) * 1.6;
      const score = (projected / capacity) * 100 + distancePenalty;
      if (score < bestScore) { bestScore = score; bestDay = index; }
    });
    if (bestDay >= 0) days[bestDay].activities.push(activity);
  });
  usedPlaceIds.clear();
  days.forEach((day, index) => {
    day.activities.forEach(activity => usedPlaceIds.add(activity.placeId));
    day.plannedMinutes = day.activities.reduce((sum, item) => sum + item.durationMinutes, 0);
    day.bufferMinutes = Math.max(0, day.activities.length - 1) * 45 + (day.activities.length > 1 ? 60 : 0);
    const travelNote = travelDay && (index === 0 || index === dayCount - 1)
      ? "Travel-day buffer reserved"
      : "Nearby stops grouped; meal and local-travel breaks allowed";
    day.planningNote = travelNote + " · " + (day.plannedMinutes / 60).toFixed(1)
      + "h activities + " + day.bufferMinutes + "m planning buffer";
  });
  const formatClock = minutes => String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
  const routeNotes = [];
  const deferredCount = selectedActivities.length - usedPlaceIds.size;
  if (deferredCount > 0) routeNotes.push(deferredCount + " selected place" + (deferredCount === 1 ? " was" : "s were") + " kept out of the daily schedule to protect time. Find them in Explore more places and add them to any day.");
  days.forEach((day, dayIndex) => {
    const remaining = day.activities.slice();
    const centre = {
      lat: remaining.reduce((sum, item) => sum + item.lat, 0) / remaining.length,
      lon: remaining.reduce((sum, item) => sum + item.lon, 0) / remaining.length
    };
    let firstIndex = 0;
    remaining.forEach((item, index) => {
      if (straightLineKm(item, centre) < straightLineKm(remaining[firstIndex], centre)) firstIndex = index;
    });
    const ordered = [remaining.splice(firstIndex, 1)[0]];
    const legs = [];
    while (remaining.length) {
      const previous = ordered[ordered.length - 1];
      let nearestIndex = 0;
      let nearestDistance = straightLineKm(previous, remaining[0]);
      remaining.forEach((item, index) => {
        const distance = straightLineKm(previous, item);
        if (distance < nearestDistance) { nearestDistance = distance; nearestIndex = index; }
      });
      legs.push(nearestDistance);
      ordered.push(remaining.splice(nearestIndex, 1)[0]);
    }
    let clock = 9 * 60;
    ordered.forEach((activity, index) => {
      if (index > 0) clock += 45;
      if (activity.category === "Food" && clock < 12 * 60) clock = 12 * 60;
      activity.time = formatClock(clock);
      clock += activity.durationMinutes;
    });
    day.activities = ordered;
    const longestLeg = legs.length ? Math.max(...legs) : 0;
    if (longestLeg > 18) routeNotes.push("Day " + (dayIndex + 1) + " has a stop more than " + Math.round(longestLeg) + " km in straight-line distance from the previous stop. Check the actual road or transit route before finalising that day.");
  });
  const destinationAccess = airportAccessFor(input.destination);
  if (destinationAccess && destinationAccess.mode === "flight") {
    const firstDay = days[0];
    const lastDay = days[days.length - 1];
    const arrival = {
      id: randomUUID(), name: "Airport → accommodation transfer",
      note: "Arrival transfer from " + destinationAccess.name + " (" + destinationAccess.code + "). Confirm your flight terminal, accommodation address and local fare before travel.",
      category: "Transport", time: "08:00", durationMinutes: 60, cost: 0,
      location: destinationAccess.name
    };
    const departure = {
      id: randomUUID(), name: "Accommodation → airport transfer",
      note: "Allow time for traffic and airport check-in at " + destinationAccess.name + " (" + destinationAccess.code + "). Confirm the pickup time locally.",
      category: "Transport", time: "16:00", durationMinutes: 60, cost: 0,
      location: destinationAccess.name
    };
    firstDay.activities.unshift(arrival);
    if (lastDay === firstDay) lastDay.activities.push(departure);
    else lastDay.activities.push(departure);
  }
  const totalActivityCost = days.reduce((sum, day) => sum + day.activities.reduce((daySum, activity) => daySum + activity.cost, 0), 0);
  const activityCap = Math.max(0, input.budgetPerPerson * 0.4);
  if (totalActivityCost > activityCap && totalActivityCost > 0) {
    const factor = activityCap / totalActivityCost;
    days.forEach(day => day.activities.forEach(activity => { activity.cost = Math.floor(activity.cost * factor); }));
  }
  const remainingPlaces = candidatePlaces.filter(place => !usedPlaceIds.has(place.id)).slice(0, 5);
  return {
    summary: boundedText(plan.summary, 500, "A personalised trip plan for " + input.destination + "."),
    days,
    recommendations: remainingPlaces.map(place => place.name + " — " + place.note),
    budgetNotes: boundedText(plan.budgetNotes, 500, "Activity costs are indicative where available. Confirm prices and access before travel."),
    budget: estimateBudget(input),
    travelAccess: destinationAccess ? { ...destinationAccess } : { mode: "unverified", note: "No curated airport gateway is available for this destination. Confirm the best flight, rail or road route before travel." },
    grounding: { source: "Travlzi curated places and OpenStreetMap", candidateCount: candidatePlaces.length, selectedCount: usedPlaceIds.size, scheduling: "deterministic workload balancing and geographic clustering" },
    routeNotes,
    generation: { provider: "Amazon Bedrock", model: modelId, type: "AI-generated planning guidance grounded in destination place data" }
  };
}

exports.handler = async function handler(event) {
  const method = event.requestContext?.http?.method;
  const route = event.routeKey || method + " " + (event.rawPath || "");
  if (method === "GET" && event.rawPath === "/health") {
    return json(200, { service: "travlzi-api", status: "ok", accounts: "enabled" });
  }
  if (route === "POST /api/pricing/estimate") {
    if ((event.body || "").length > 10000) return json(413, { error: "Request body is too large" });
    let payload;
    try { payload = JSON.parse(event.body || ""); } catch { return json(400, { error: "Request body must be valid JSON" }); }
    if (!validRequest(payload)) return json(400, { error: "Invalid pricing request" });
    return json(200, { estimate: estimateBudget(payload) });
  }
  if (route === "POST /api/itinerary") {
    if ((event.body || "").length > 10000) return json(413, { error: "Request body is too large" });
    let payload;
    try { payload = JSON.parse(event.body || ""); } catch { return json(400, { error: "Request body must be valid JSON" }); }
    if (!validRequest(payload)) return json(400, { error: "Invalid itinerary request" });
    if (!sanitizeCandidatePlaces(payload.candidatePlaces).length) {
      return json(422, { error: "Travlzi could not find named, mappable places for this destination. No unverified attractions were added.", code: "NO_GROUNDED_PLACES" });
    }
    try {
      return json(200, await generateItinerary(payload));
    } catch (error) {
      console.error("Bedrock itinerary generation failed:", (error && error.name) || "UnknownError", String((error && error.message) || "No error message").slice(0, 1000));
      return json(503, { error: "AI itinerary generation is temporarily unavailable. Please try again shortly.", code: "AI_GENERATION_FAILED" });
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
