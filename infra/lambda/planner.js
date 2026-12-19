const {
  DynamoDBClient, GetItemCommand, UpdateItemCommand, QueryCommand, ScanCommand,
  PutItemCommand, DeleteItemCommand
} = require("@aws-sdk/client-dynamodb");
const {
  S3Client, PutObjectCommand, HeadObjectCommand, GetObjectCommand, DeleteObjectCommand
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { randomUUID } = require("node:crypto");
const {
  buildPricingSnapshot, buildDestinationPricingCatalogue,
  completeDestinationDailyCosts, destinationBaselineType, destinationDailyCostInr
} = require("./pricing");
const DESTINATION_PRICING_CATALOGUE = require("./destination-pricing-catalogue.json");
const CITY_PRICING_COORDINATES = require("./city-pricing-coordinates.json").coordinates;

const ddb = new DynamoDBClient({});
const s3 = new S3Client({});
const idProofBucket = process.env.ID_PROOF_BUCKET || "";
const idProofDeleteAfter = process.env.ID_PROOF_DELETE_AFTER || "NOT_CONFIGURED";
const tableName = process.env.USER_DATA_TABLE;
const idProofTableName = process.env.ID_PROOF_TABLE || tableName;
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
function validPricingRequest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  if (typeof input.destination !== "string" || !input.destination.trim() || input.destination.length > 120) return false;
  if (typeof input.origin !== "string" || !input.origin.trim() || input.origin.length > 120) return false;
  const travellers = input.travellers === undefined ? 2 : input.travellers;
  const nights = input.nights === undefined ? 4 : input.nights;
  const rooms = input.rooms === undefined ? Math.max(1, Math.ceil(travellers / 2)) : input.rooms;
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 999) return false;
  if (!Number.isInteger(nights) || nights < 1 || nights > 30) return false;
  if (!Number.isInteger(rooms) || rooms < 1 || rooms > 500) return false;
  if (input.cabin !== undefined && input.cabin !== "economy") return false;
  if (input.snapshotDate !== undefined && !isRealDate(input.snapshotDate)) return false;
  if ((input.startDate === undefined) !== (input.endDate === undefined)) return false;
  if (input.startDate !== undefined) {
    if (!isRealDate(input.startDate) || !isRealDate(input.endDate)) return false;
    const dateNights = (Date.parse(input.endDate + "T00:00:00Z") - Date.parse(input.startDate + "T00:00:00Z")) / 86400000;
    if (dateNights !== nights) return false;
  }
  return true;
}

function validRequest(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  if (typeof input.destination !== "string" || !input.destination.trim() || input.destination.length > 120) return false;
  if (typeof input.origin !== "string" || input.origin.length > 120) return false;
  if (!isRealDate(input.startDate) || !isRealDate(input.endDate)) return false;
  if (!Number.isInteger(input.travellers) || input.travellers < 1 || input.travellers > 999) return false;
  if (typeof input.style !== "string" || input.style.length > 40) return false;
  if (input.interests !== undefined && (typeof input.interests !== "string" || input.interests.length > 500)) return false;
  if (input.candidatePlaces !== undefined && (!Array.isArray(input.candidatePlaces) || input.candidatePlaces.length > 100)) return false;
  if (input.roomSharing !== undefined && (!Number.isInteger(input.roomSharing) || input.roomSharing < 1 || input.roomSharing > 4)) return false;
  if (input.budgetTier !== undefined && !["economy","premium","luxury"].includes(input.budgetTier)) return false;
  if (!Number.isFinite(input.budgetPerPerson) || input.budgetPerPerson < 0 || input.budgetPerPerson > 100000000) return false;
  if (input.budgetMinPerPerson !== undefined && (!Number.isFinite(input.budgetMinPerPerson) || input.budgetMinPerPerson < 0 || input.budgetMinPerPerson > input.budgetPerPerson)) return false;
  const days = (Date.parse(input.endDate + "T00:00:00Z") - Date.parse(input.startDate + "T00:00:00Z")) / 86400000;
  return days >= 0 && days <= 30;
}
// Only destinations with a published, attributable cost source receive a daily estimate.
// Missing destinations remain unavailable; no regional or distance-based cost is fabricated.
const DESTINATION_DAILY_COSTS_INR = completeDestinationDailyCosts(DESTINATION_PRICING_CATALOGUE);
const PLACE_ALIASES = {
  "bangalore":"bengaluru","bombay":"mumbai","madras":"chennai","calcutta":"kolkata",
  "mysore":"mysuru","pondicherry":"puducherry","cochin":"kochi","trivandrum":"thiruvananthapuram",
  "banaras":"varanasi","benares":"varanasi","kashi":"varanasi","ooty":"ooty","udhagamandalam":"ooty",
  "gurgaon":"gurugram","calicut":"kozhikode","alleppey":"alappuzha","trichur":"thrissur",
  "new delhi":"delhi","dilli":"delhi","new york":"new york city","nyc":"new york city",
  "kl":"kuala lumpur","hk":"hong kong","agatti":"agatti island"
};
function canonicalPlaceKey(name) {
  const key=String(name||"").trim().toLowerCase().split(" ").filter(Boolean).join(" ");
  return PLACE_ALIASES[key]||key;
}
function destinationCostFor(name, budgetTier = "premium") {
  const key = canonicalPlaceKey(name);
  const aliases = { "mysuru, india": "mysuru", "mysore, india": "mysuru", "agatti": "agatti island", "new york, usa": "new york city" };
  return destinationDailyCostInr(aliases[key] || key, budgetTier);
}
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
function roundHundred(value) { return Math.max(0, Math.round(value / 100) * 100); }
function estimateBudget(input) {
  const nights = Number.isInteger(input.nights) ? input.nights :
    Math.max(0, Math.round((Date.parse(input.endDate + "T00:00:00Z") - Date.parse(input.startDate + "T00:00:00Z")) / 86400000));
  const days = nights + 1;
  const travellers = input.travellers;
  const rooms = Number.isInteger(input.rooms) ? input.rooms : Math.max(1, Math.ceil(travellers / 2));
  const perPersonBudget = Number(input.budgetPerPerson) || 0;
  const baseDaily = destinationCostFor(input.destination, input.budgetTier || "premium");
  const snapshot = buildPricingSnapshot({
    origin: input.origin,
    destination: input.destination,
    travellers,
    nights,
    rooms,
    cabin: "economy",
    snapshotDate: input.snapshotDate || "2026-12-15",
    budgetTier: input.budgetTier || "premium"
  }, DESTINATION_DAILY_COSTS_INR, CITY_PRICING_COORDINATES,
  destinationBaselineType(input.destination), input.budgetTier || "premium");
  const hotel = snapshot.components.accommodation;
  const hotelPerPersonForTrip = hotel.tripTotal ? {
    min: Math.round(hotel.tripTotal.min / travellers),
    max: Math.round(hotel.tripTotal.max / travellers)
  } : null;
  const baselineType = destinationBaselineType(input.destination);
  const estimatedDaily = baseDaily === null ? null : Math.round(baseDaily);
  // The published source gives an all-in daily total, not a verifiable component split.
  // Do not invent hotel/food/transport percentages.
  const categorySplit = null;
  return {
    currency: "INR",
    travellers,
    days,
    nights,
    budgetTier: input.budgetTier || "economy",
    budgetPerPerson: Math.round(perPersonBudget),
    groupBudget: Math.round(perPersonBudget * travellers),
    destinationEstimate: baseDaily === null ? null : {
      destination: input.destination,
      perPersonPerDay: estimatedDaily,
      perPersonForTrip: estimatedDaily * days,
      groupForTrip: estimatedDaily * days * travellers,
      categoryBreakdownPerPersonPerDay: categorySplit,
      basis: "published-city-from-price",
      baselineType,
      source: "TieredTravel city-level published daily cost",
      sourceUrl: "https://tieredtravel.com/cost-per-day",
      sourceUpdatedAt: "2026-12-13",
      sourceCurrency: "USD",
      fxRateUsdInr: 92.213,
      fxDate: "2026-12-15",
      priceTier: input.budgetTier || "premium",
      includes: ["shared-room accommodation", "food", "local transport", "ordinary sightseeing"],
      excludes: ["visas", "insurance", "premium experiences"],
      priceStatus: "indicative-estimate"
    },
    tripEstimate: {
      basis: "destination-specific-indicative-pricing-snapshot",
      origin: input.origin,
      destination: input.destination,
      roomsNeeded: rooms,
      flightsReturnPerPerson: snapshot.components.flights.perPerson?.estimate ?? null,
      flightEstimatePerPerson: snapshot.components.flights.perPerson,
      flightEstimateGroup: snapshot.components.flights.range,
      flightPricingStatus: snapshot.components.flights.status,
      flightDistanceKm: snapshot.components.flights.distanceKm,
      hotelPerRoomPerNight: null,
      onGroundPerPersonPerDay: estimatedDaily,
      onGroundGroupForTrip: estimatedDaily === null ? null : estimatedDaily * days * travellers,
      hotelPerPersonForTrip,
      totalPerPerson: snapshot.total.status === "indicative-estimate"
        ? Math.round(snapshot.components.flights.perPerson.estimate + (estimatedDaily * days)) : null,
      totalGroup: snapshot.total.status === "indicative-estimate"
        ? Math.round(snapshot.components.flights.amount + (estimatedDaily * days * travellers)) : null,
      totalStatus: snapshot.total.status,
      totalRange: snapshot.total.range,
      disclaimer: "Indicative planning references only. City daily costs are published 'from' prices converted at the dated RBI/FBIL rate. Flight references are stored route observations doubled for a rough return estimate; neither is a live or date-matched quote."
    },
    pricingSnapshot: snapshot,
    pricingType: snapshot.total.status === "indicative-estimate" ? "indicative-estimate" : "indicative-with-unavailable-components",
    disclaimer: "All figures are indicative references, not live prices or booking quotes. Destination daily costs use sourced city-level published prices; flight estimates are shown only for routes with a stored researched fare sample. Missing data remains unavailable."
  };
}
function normalizeCognitoGroups(rawGroups) {
  // API Gateway normally exposes JWT claim values as strings. Depending on
  // serialization, a multi-value Cognito claim can arrive as an array, a
  // JSON-encoded array, or (occasionally) a JSON string encoded twice.
  let value = rawGroups;
  for (let depth = 0; depth < 3; depth++) {
    if (Array.isArray(value)) {
      return value
        .filter(group => typeof group === "string")
        .map(group => group.trim())
        .filter(Boolean);
    }
    if (typeof value !== "string" || !value.trim()) return [];
    const trimmed = value.trim();
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed === value) break;
      value = parsed;
      continue;
    } catch {
      // Some API Gateway claim serializations wrap unquoted group names in
      // brackets, e.g. [TravlziAdmins], which is not valid JSON.
      const unwrapped = trimmed.startsWith("[") && trimmed.endsWith("]")
        ? trimmed.slice(1, -1).trim()
        : trimmed;
      return unwrapped
        .split(/[;,]/)
        .map(group => group.trim().replace(/^["']|["']$/g, "").trim())
        .filter(Boolean);
    }
  }
  if (Array.isArray(value)) {
    return value
      .filter(group => typeof group === "string")
      .map(group => group.trim())
      .filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    return value.trim().split(/[;,]/).map(group => group.trim()).filter(Boolean);
  }
  return [];
}

function userClaims(event) {
  const claims = event.requestContext?.authorizer?.jwt?.claims;
  if (!claims?.sub) return null;

  const rawGroups = claims["cognito:groups"];
  const groups = normalizeCognitoGroups(rawGroups);
  const isAdmin = groups.some(group => group.toLowerCase() === "travlziadmins");

  // Temporary, privacy-safe diagnostic: never log tokens, email addresses,
  // subject IDs, or the full claims object. This tells us what API Gateway
  // actually passed to Lambda if the admin check still fails.
  if (event.routeKey === "GET /api/admin/bookings") {
    console.info("Travlzi admin claim diagnostic", {
      groupClaimPresent: rawGroups !== undefined && rawGroups !== null,
      groupClaimType: Array.isArray(rawGroups) ? "array" : typeof rawGroups,
      normalizedGroups: groups,
      isAdmin,
      claimKeys: Object.keys(claims)
    });
  }

  return {
    userId: String(claims.sub),
    isAdmin
  };
}

function encodeAdminCursor(key) {
  return key ? Buffer.from(JSON.stringify(key)).toString("base64url") : null;
}
function decodeAdminCursor(value) {
  if (!value) return undefined;
  if (typeof value !== "string" || value.length > 2048) throw new Error("Invalid page cursor");
  try {
    const parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.userId?.S !== "string" || typeof parsed.recordKey?.S !== "string") throw new Error();
    return parsed;
  } catch {
    throw new Error("Invalid page cursor");
  }
}
async function adminBookingPage(event) {
  let cursor;
  try { cursor = decodeAdminCursor(event.queryStringParameters?.cursor); }
  catch { return json(400, { error: "Invalid page cursor" }); }
  const page = await ddb.send(new ScanCommand({
    TableName: tableName,
    FilterExpression: "begins_with(#recordKey, :bookingPrefix)",
    ExpressionAttributeNames: { "#recordKey": "recordKey" },
    ExpressionAttributeValues: { ":bookingPrefix": av("BOOKING#") },
    ExclusiveStartKey: cursor,
    Limit: 50,
  }));
  const records = (page.Items || []).map(unmarshall);
  const bookings = await Promise.all(records.map(async booking => {
    let proofStatus = "NOT_SUBMITTED";
    let proofCount = 0;
    if (idProofTableName && booking.userId && booking.bookingId) {
      const proofs = await ddb.send(new QueryCommand({
        TableName: idProofTableName,
        KeyConditionExpression: "userId = :userId AND begins_with(recordKey, :prefix)",
        ExpressionAttributeValues: {
          ":userId": av(booking.userId),
          ":prefix": av("IDPROOF#" + booking.bookingId + "#"),
        },
        ProjectionExpression: "uploadStatus",
      }));
      const statuses = (proofs.Items || []).map(item => unmarshall(item).uploadStatus);
      proofCount = statuses.length;
      if (statuses.length) {
        proofStatus = statuses.every(status => status === "UPLOADED")
          ? "RECEIVED"
          : statuses.some(status => status === "UPLOADED") ? "PARTIAL" : "PENDING";
      }
    }
    return {
      bookingId: booking.bookingId,
      reference: "TRV-" + String(booking.bookingId || "").slice(0, 8).toUpperCase(),
      tripCode: booking.tripCode,
      tripTitle: booking.tripTitle,
      departureLabel: booking.departureLabel,
      fullName: booking.fullName,
      email: booking.email,
      phone: booking.phone,
      travellerCount: booking.travellerCount,
      travellerNames: booking.travellerNames,
      packageSubtotalInr: booking.packageSubtotalInr,
      currency: booking.currency,
      status: booking.status,
      taxStatus: booking.taxStatus,
      createdAt: booking.createdAt,
      adultsOnlyConfirmed: booking.adultsOnlyConfirmed === true,
      idProofStatus: proofStatus,
      idProofCount: proofCount,
    };
  }));
  return json(200, {
    bookings,
    nextCursor: encodeAdminCursor(page.LastEvaluatedKey),
    pageSize: 50,
  });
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
  return raw.slice(0, 100).map(item => {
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
      costKnown: item.costKnown === true,
      durationMinutes: Number.isFinite(Number(item.durationMinutes)) && Number(item.durationMinutes) >= 15
        ? Math.min(720, Math.round(Number(item.durationMinutes) / 15) * 15) : null,
      familyFit: ["easy", "moderate", "challenging"].includes(item.familyFit) ? item.familyFit : "moderate"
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
  const destinationKey = String(input.destination||"").toLowerCase().replace(/[^a-z]/g,"");
  const isChikkamagaluru = /chikmagalur|chikkamagaluru/.test(destinationKey);
  const isLongRegionalExcursion = p => /kudremukh|horanadu|sringeri|halebidu|belur|belavadi|amruthapura/.test(textOf(p));
  const isHeritageStop = p => isTempleOrShrine(p) || (p.category==="Culture" && /temple|heritage|historic|matha|shrine|architecture/.test(textOf(p)));
  const familyFocused = party==="kids" || party==="parents" || party==="multigen" || style==="family";
  const isTempleOrShrine = p => /\b(temple|mandir|shrine|matha|ashram|peetha)\b/.test(textOf(p));
  const isFamilyExperience = p => /park|garden|lake|waterfall|coffee|estate|wildlife|sanctuary|viewpoint|museum|boat|nature|picnic|toy train/.test(textOf(p));
  const score = p => {
    const t=textOf(p); let value=({Attraction:4,Culture:4,Food:3,Nature:4})[p.category]||1;
    if(style==="relaxed") value += /garden|beach|lake|viewpoint|waterfront|park/.test(t)?3:-1;
    if(style==="adventure") value += /trek|hike|trail|waterfall|wildlife|cycling|kayak/.test(t)?5:0;
    if(style==="culture") value += /museum|heritage|temple|palace|fort|historic|market/.test(t)?5:0;
    if(style==="family") value += /zoo|aquarium|park|garden|beach|interactive|museum/.test(t)?4:0;
    if(style==="budget") value += p.costKnown && p.cost===0 ? 2 : -0.5;
    if(party==="kids" || party==="parents" || party==="multigen") value += p.familyFit==="easy"?4:(p.familyFit==="challenging"?-12:0);
    if(style==="family") value += p.familyFit==="easy"?3:(p.familyFit==="challenging"?-6:1);
    if(familyFocused && isFamilyExperience(p)) value += 5;
    if(familyFocused && isTempleOrShrine(p)) value -= 12;
    if(interests.some(x=>["foodie","food"].includes(x)) && (p.category==="Food" || /market|street food|cafe|restaurant/.test(t))) value+=5;
    if(interests.some(x=>["trekking","adventure"].includes(x)) && /trek|hike|trail|climb|adventure/.test(t)) value+=6;
    if(interests.some(x=>["culture","heritage"].includes(x)) && (p.category==="Culture" || /heritage|museum|temple|palace|fort/.test(t))) value+=5;
    if(interests.some(x=>["nature","wildlife"].includes(x)) && (p.category==="Nature" || /wildlife|bird|sanctuary|lake|waterfall|forest/.test(t))) value+=5;
    if(interests.some(x=>["beaches","beach"].includes(x)) && /beach|coast|sea|shore/.test(t)) value+=6;
    if(interests.includes("shopping") && /market|shopping|bazaar|mall|craft/.test(t)) value+=5;
    if((party==="kids" || party==="parents" || party==="multigen") && /extreme|strenuous|technical climb|high-altitude/.test(t)) value-=10;
    return value;
  };
  const duration = p => p.durationMinutes || (p.category==="Food" ? 60 : p.category==="Nature" ? 90 : p.category==="Culture" ? 90 : 75);
  // Chikkamagaluru family plans keep temples, heritage and regional excursions out of the scheduled itinerary. They remain available in recommendations below.
  const eligiblePlaces = familyFocused && isChikkamagaluru
    ? places.filter(p=>!isLongRegionalExcursion(p) && !isHeritageStop(p))
    : places;
  const ranked = eligiblePlaces.map(p=>({...p,_score:score(p),_duration:duration(p)}))
    .sort((a,b)=>b._score-a._score || Number(a.cost||0)-Number(b.cost||0) || a.name.localeCompare(b.name));
  const dayCapacity = i => dayCount===1 ? 0 : (i===0 || i===dayCount-1 ? 210 : pace.minutes);
  const assigned = new Set();
  let familyTempleCount = 0;
  const canSelectFamilyPlace = p => !familyFocused || !isHeritageStop(p) || familyTempleCount < 1;
  const dayWork = Array(dayCount).fill(0);
  const daySpend = Array(dayCount).fill(0);
  const totalBudget = Math.max(0,Number(input.budgetPerPerson)||0)*0.4;
  const budgetPerDay = totalBudget/dayCount;
  const centres = [];
  // Family trips should stay around a practical local base instead of spreading
  // each day's seed across the entire district.
  if (ranked.length) {
    const first=ranked[0]; centres.push(first);
    while(centres.length<Math.min(dayCount,ranked.length)) {
      let next=null,best=-Infinity;
      ranked.filter(p=>!centres.includes(p)).forEach(p=>{
        const distanceFromBase=km(p,first);
        const value=familyFocused
          ? (distanceFromBase<=30 ? p._score-distanceFromBase*0.35 : -Infinity)
          : Math.min(...centres.map(seed=>km(p,seed))) + p._score*0.08;
        if(value>best){best=value;next=p;}
      });
      // If no further family stop is within the local radius, leave this
      // day without a seed rather than silently choosing a distant attraction.
      if(!next)break;
      centres.push(next);
    }
  }
  centres.forEach((place,index)=>{
    if(index>=dayCount)return;
    const cost=place.costKnown?place.cost:0;
    const familySeedWithinRadius=!familyFocused || km(place,centres[0])<=30;
    if(familySeedWithinRadius && canSelectFamilyPlace(place) && place._duration<=dayCapacity(index) && cost<=totalBudget) {
      days[index].activities.push(place);assigned.add(place.id);
      if(isHeritageStop(place)) familyTempleCount++;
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
      const options=ranked.filter(p=>!assigned.has(p.id) && canSelectFamilyPlace(p)).map(p=>{
        const anchor=centres[i] || days[i].activities[0];
        const distance=anchor?km(p,anchor):0;
        const current=days[i].activities.filter(a=>a.category!=="Transport");
        const route=[...current,p];
        let routeKm=0;
        for(let j=1;j<route.length;j++) routeKm+=km(route[j-1],route[j]);
        const familyDistanceOk=!familyFocused || (distance<=30 && routeKm<=90);
        return {p,distance,familyDistanceOk};
      }).filter(x=>x.familyDistanceOk).sort((a,b)=>{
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
      if(isHeritageStop(pick.p)) familyTempleCount++;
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
  const suggestionPool=(familyFocused && isChikkamagaluru ? places : ranked).map(p=>({...p,_score:score(p)}))
    .filter(p=>!assigned.has(p.id))
    .sort((a,b)=>b._score-a._score || a.name.localeCompare(b.name));
  const suggestedPlaces=suggestionPool.slice(0,12);
  if(familyFocused && isChikkamagaluru){
    const optionalOnly=places.filter(p=>(isHeritageStop(p)||isLongRegionalExcursion(p))&&!assigned.has(p.id));
    const included=new Set(suggestedPlaces.map(p=>p.id));
    optionalOnly.forEach(p=>{if(!included.has(p.id)){suggestedPlaces.push({...p,_score:score(p)});included.add(p.id);}});
  }
  const unused=suggestedPlaces.map(p=>({id:p.id,name:p.name,category:p.category,note:p.note,lat:p.lat,lon:p.lon,cost:p.cost,costKnown:p.costKnown,familyFit:p.familyFit}));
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

async function cleanupExpiredIdProofs() {
  if (!idProofBucket) return json(200, { deleted: 0, skipped: true });
  const today = new Date().toISOString().slice(0, 10);
  let cursor;
  let deleted = 0;
  do {
    const page = await ddb.send(new QueryCommand({
      TableName: idProofTableName,
      IndexName: "deleteAfter-index",
      KeyConditionExpression: "cleanupPartition = :pending AND deleteAfter <= :today",
      ExpressionAttributeValues: {
        ":pending": av("PENDING"), ":today": av(today)
      },
      ExclusiveStartKey: cursor
    }));
    for (const raw of page.Items || []) {
      const item = unmarshall(raw);
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: idProofBucket, Key: item.objectKey }));
        await ddb.send(new DeleteItemCommand({
          TableName: idProofTableName,
          Key: marshall({ userId: item.userId, recordKey: item.recordKey })
        }));
        deleted++;
      } catch (error) {
        console.error("ID proof cleanup item failed:", String(error?.name || "UnknownError"));
      }
    }
    cursor = page.LastEvaluatedKey;
  } while (cursor);
  return json(200, { deleted, checkedAt: new Date().toISOString() });
}

async function bookingForUser(userId, bookingId) {
  if (typeof bookingId !== "string" || !/^[0-9a-f-]{36}$/i.test(bookingId)) return null;
  const result = await ddb.send(new GetItemCommand({
    TableName: tableName,
    Key: marshall({ userId, recordKey: "BOOKING#" + bookingId })
  }));
  return result.Item ? unmarshall(result.Item) : null;
}

function supportedIdSignature(bytes, contentType) {
  if (contentType === "application/pdf") return bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  if (contentType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === "image/png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  return false;
}

exports.handler = async function handler(event) {
  if (event.source === "travlzi.id-proof-cleanup") return cleanupExpiredIdProofs();
  const method = event.requestContext?.http?.method;
  const route = event.routeKey || method + " " + (event.rawPath || "");
  if (method === "GET" && event.rawPath === "/api/auth/config") {
    const clientId = process.env.COGNITO_USER_POOL_CLIENT_ID || "";
    if (!clientId) return json(503, { error: "Account configuration is unavailable." });
    return json(200, { clientId });
  }
  if (method === "GET" && event.rawPath === "/health") {
    return json(200, { service: "travlzi-api", status: "ok", accounts: "enabled", plannerEngine: "deterministic-v2" });
  }
  if (method === "GET" && event.rawPath === "/api/pricing/catalogue") {
    return json(200, buildDestinationPricingCatalogue(DESTINATION_PRICING_CATALOGUE, DESTINATION_DAILY_COSTS_INR));
  }
  if (route === "POST /api/pricing/estimate") {
    if ((event.body || "").length > 10000) return json(413, { error: "Request body is too large" });
    let payload;
    try { payload = JSON.parse(event.body || ""); } catch { return json(400, { error: "Request body must be valid JSON" }); }
    if (!validPricingRequest(payload)) return json(400, { error: "Invalid pricing request" });
    return json(200, { estimate: estimateBudget({
      ...payload,
      travellers: payload.travellers === undefined ? 2 : payload.travellers,
      nights: payload.nights === undefined ? 4 : payload.nights,
      rooms: payload.rooms === undefined ? Math.max(1, Math.ceil((payload.travellers === undefined ? 2 : payload.travellers) / 2)) : payload.rooms,
      budgetPerPerson: Number(payload.budgetPerPerson) || 0
    }) });
  }
  if (route === "GET /api/published-trips/{slug}") {
    const slug = String(event.pathParameters?.slug || "");
    if (!/^[a-z0-9-]{3,100}$/.test(slug)) return json(400, { error: "Invalid trip link." });
    const result = await ddb.send(new GetItemCommand({
      TableName: tableName,
      Key: marshall({ userId: "SYSTEM#PUBLISHED_TRIPS", recordKey: "PUBLISHED#" + slug }),
    }));
    if (!result.Item) return json(404, { error: "Published trip not found." });
    const saved = unmarshall(result.Item);
    if (saved.status !== "published" || saved.frozen !== true) return json(404, { error: "Published trip not found." });
    return json(200, { trip: saved.data });
  }
  if (route === "POST /api/itinerary") {
    if ((event.body || "").length > 40000) return json(413, { error: "Request body is too large" });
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

  if (route === "GET /api/admin/published-trips/{slug}") {
    if (!user.isAdmin) return json(403, { error: "Admin access required" });
    const slug = String(event.pathParameters?.slug || "");
    if (!/^[a-z0-9-]{3,100}$/.test(slug)) return json(400, { error: "Invalid trip link." });
    const result = await ddb.send(new GetItemCommand({
      TableName: tableName,
      Key: marshall({ userId: "SYSTEM#PUBLISHED_TRIPS", recordKey: "PUBLISHED#" + slug }),
    }));
    if (!result.Item) return json(404, { error: "No saved admin version yet." });
    return json(200, { trip: unmarshall(result.Item).data });
  }

  if (route === "PUT /api/admin/published-trips/{slug}") {
    if (!user.isAdmin) return json(403, { error: "Admin access required" });
    if ((event.body || "").length > 45000) return json(413, { error: "Published trip is too large." });
    let body;
    try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Invalid JSON." }); }
    const trip = body?.trip;
    const slug = String(event.pathParameters?.slug || "");
    if (!/^[a-z0-9-]{3,100}$/.test(slug) || !trip || typeof trip !== "object" || Array.isArray(trip) ||
        trip.slug !== slug || typeof trip.title !== "string" || !trip.title.trim() ||
        typeof trip.destination !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(trip.startDate || "") ||
        !/^\d{4}-\d{2}-\d{2}$/.test(trip.endDate || "") ||
        !Array.isArray(trip.days) || trip.days.length < 1 || trip.days.length > 31 ||
        !Number.isInteger(Number(trip.adults)) || Number(trip.adults) < 1 ||
        typeof trip.priceVisible !== "boolean" || typeof trip.frozen !== "boolean") {
      return json(400, { error: "Trip details are incomplete or invalid." });
    }
    if (trip.priceVisible && (!Number.isFinite(Number(trip.priceAmount)) || Number(trip.priceAmount) < 0 || typeof trip.priceLabel !== "string" || !trip.priceLabel.trim())) {
      return json(400, { error: "A visible price requires a valid amount and label." });
    }
    const saved = {
      userId: "SYSTEM#PUBLISHED_TRIPS",
      recordKey: "PUBLISHED#" + slug,
      slug,
      status: trip.status === "published" ? "published" : "draft",
      frozen: trip.frozen === true,
      data: { ...trip, slug, status: trip.status === "published" ? "published" : "draft", frozen: trip.frozen === true },
      updatedAt: new Date().toISOString(),
      updatedBy: user.userId,
    };
    await ddb.send(new PutItemCommand({ TableName: tableName, Item: marshall(saved) }));
    return json(200, { trip: saved.data });
  }

  if (route === "GET /api/admin/bookings") {
    if (!user.isAdmin) return json(403, { error: "Admin access required" });
    return adminBookingPage(event);
  }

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

  if (route === "POST /api/bookings/{bookingId}/id-upload-url") {
    if (!idProofBucket || !/^\d{4}-\d{2}-\d{2}$/.test(idProofDeleteAfter) || !isRealDate(idProofDeleteAfter)) {
      return json(503, { error: "Secure ID uploads are not enabled until the trip-end deletion date is configured." });
    }
    if ((event.body || "").length > 3000) return json(413, { error: "Upload request is too large" });
    let body;
    try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Invalid JSON" }); }
    const bookingId = event.pathParameters?.bookingId;
    const booking = await bookingForUser(user.userId, bookingId);
    if (!booking || booking.tripCode !== "pondicherry-jan-group-trip") return json(404, { error: "Booking not found" });
    const travellerIndex = Number(body.travellerIndex);
    const documentTypes = new Set(["passport","driving-licence","voter-id","other-photo-id"]);
    const contentTypes = new Set(["application/pdf","image/jpeg","image/png"]);
    if (body.consentAccepted !== true || !Number.isInteger(travellerIndex) || travellerIndex < 0 || travellerIndex >= booking.travellerCount ||
        !documentTypes.has(body.documentType) || !contentTypes.has(body.contentType) ||
        !Number.isInteger(body.fileSize) || body.fileSize < 1 || body.fileSize > 5 * 1024 * 1024) {
      return json(400, { error: "Choose a supported photo ID file under 5 MB for a registered traveller." });
    }
    const documentId = randomUUID();
    const objectKey = "id-proofs/" + user.userId + "/" + bookingId + "/" + documentId;
    const recordKey = "IDPROOF#" + bookingId + "#" + documentId;
    const createdAt = new Date().toISOString();
    await ddb.send(new PutItemCommand({
      TableName: idProofTableName,
      Item: marshall({
        userId: user.userId, recordKey, bookingId, documentId, objectKey,
        travellerIndex, documentType: body.documentType, contentType: body.contentType,
        expectedSize: body.fileSize, uploadStatus: "PENDING",
        cleanupPartition: "PENDING", deleteAfter: idProofDeleteAfter,
        consentAccepted: true, consentAcceptedAt: createdAt, createdAt
      }),
      ConditionExpression: "attribute_not_exists(recordKey)"
    }));
    const uploadUrl = await getSignedUrl(s3, new PutObjectCommand({
      Bucket: idProofBucket, Key: objectKey, ContentType: body.contentType
    }), { expiresIn: 300 });
    return json(200, { documentId, uploadUrl, expiresInSeconds: 300, deleteAfter: idProofDeleteAfter });
  }

  if (route === "POST /api/bookings/{bookingId}/id-proof-complete") {
    if ((event.body || "").length > 1000) return json(413, { error: "Completion request is too large" });
    let body;
    try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Invalid JSON" }); }
    const bookingId = event.pathParameters?.bookingId;
    const booking = await bookingForUser(user.userId, bookingId);
    if (!booking || booking.tripCode !== "pondicherry-jan-group-trip") return json(404, { error: "Booking not found" });
    const documentId = typeof body.documentId === "string" && /^[0-9a-f-]{36}$/i.test(body.documentId) ? body.documentId : "";
    if (!documentId) return json(400, { error: "Invalid document reference" });
    const recordKey = "IDPROOF#" + bookingId + "#" + documentId;
    const saved = await ddb.send(new GetItemCommand({
      TableName: idProofTableName, Key: marshall({ userId: user.userId, recordKey })
    }));
    if (!saved.Item) return json(404, { error: "Upload record not found" });
    const metadata = unmarshall(saved.Item);
    const head = await s3.send(new HeadObjectCommand({ Bucket: idProofBucket, Key: metadata.objectKey }));
    if (!head.ContentLength || head.ContentLength !== metadata.expectedSize || head.ContentLength > 5 * 1024 * 1024 ||
        head.ContentType !== metadata.contentType) {
      await s3.send(new DeleteObjectCommand({ Bucket: idProofBucket, Key: metadata.objectKey }));
      await ddb.send(new DeleteItemCommand({ TableName: idProofTableName, Key: marshall({ userId: user.userId, recordKey }) }));
      return json(400, { error: "Uploaded file did not match the selected file details." });
    }
    const sample = await s3.send(new GetObjectCommand({ Bucket: idProofBucket, Key: metadata.objectKey, Range: "bytes=0-7" }));
    const bytes = Buffer.from(await sample.Body.transformToByteArray());
    if (!supportedIdSignature(bytes, metadata.contentType)) {
      await s3.send(new DeleteObjectCommand({ Bucket: idProofBucket, Key: metadata.objectKey }));
      await ddb.send(new DeleteItemCommand({ TableName: idProofTableName, Key: marshall({ userId: user.userId, recordKey }) }));
      return json(400, { error: "The file contents do not match the selected document format." });
    }
    await ddb.send(new UpdateItemCommand({
      TableName: idProofTableName,
      Key: marshall({ userId: user.userId, recordKey }),
      UpdateExpression: "SET #uploadStatus = :uploaded, #uploadedAt = :uploadedAt",
      ExpressionAttributeNames: { "#uploadStatus": "uploadStatus", "#uploadedAt": "uploadedAt" },
      ExpressionAttributeValues: { ":uploaded": av("UPLOADED"), ":uploadedAt": av(new Date().toISOString()) }
    }));
    return json(200, { status: "received" });
  }

  if (route === "POST /api/bookings") {
    if ((event.body || "").length > 12000) return json(413, { error: "Booking request is too large" });
    let body;
    try { body = JSON.parse(event.body || "{}"); } catch { return json(400, { error: "Invalid JSON" }); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json(400, { error: "Invalid booking request" });
    const fullName = boundedText(body.fullName, 100);
    const email = boundedText(body.email, 254).toLowerCase();
    const phone = boundedText(body.phone, 24);
    const travellerCount = Number(body.travellerCount);
    const travellerNames = Array.isArray(body.travellerNames)
      ? body.travellerNames.map(name => boundedText(name, 100)).filter(Boolean)
      : [];
    if (body.tripCode !== "pondicherry-jan-group-trip" ||
        !fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !/^\+?[0-9\s()-]{8,20}$/.test(phone) ||
        !Number.isInteger(travellerCount) || travellerCount < 1 || travellerCount > 6 ||
        travellerNames.length !== travellerCount ||
        !travellerNames.every(name => name.length >= 2) ||
        body.termsAccepted !== true || body.adultsOnlyConfirmed !== true ||
        body.termsVersion !== "pondicherry-2026-12") {
      return json(400, { error: "Please check your contact details, traveller names and required terms acceptance." });
    }
    const bookingId = randomUUID();
    const unitPriceInr = 22000;
    const booking = {
      userId: user.userId,
      recordKey: "BOOKING#" + bookingId,
      bookingId,
      tripCode: body.tripCode,
      tripTitle: "Pondicherry Women's Group Trip",
      departureLabel: "22–25 January 2027",
      fullName,
      email,
      phone,
      travellerCount,
      travellerNames,
      currency: "INR",
      unitPriceInr,
      packageSubtotalInr: unitPriceInr * travellerCount,
      taxStatus: "to-be-confirmed-before-payment",
      status: "REQUESTED",
      termsVersion: body.termsVersion,
      adultsOnlyConfirmed: true,
      adultsOnlyConfirmedAt: new Date().toISOString(),
      termsAcceptedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    await ddb.send(new PutItemCommand({ TableName: tableName, Item: marshall(booking) }));
    return json(201, {
      booking: {
        bookingId,
        reference: "TRV-" + bookingId.slice(0, 8).toUpperCase(),
        status: booking.status,
        packageSubtotalInr: booking.packageSubtotalInr,
        currency: booking.currency,
        taxStatus: booking.taxStatus,
      },
    });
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
