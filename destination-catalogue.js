/* Expanded Travlzi destination directory.
 * Names are searchable destination choices, not a claim that every place has a
 * fully curated activity guide. Coordinates, routes, opening hours and prices
 * are intentionally not fabricated; missing details are resolved or labelled
 * unavailable by the planner until verified data is added.
 */
(() => {
  const groups = {
    India: [
      "Agartala","Agra","Ahmedabad","Aizawl","Ajmer","Alappuzha","Amritsar","Anand","Aurangabad","Ayodhya",
      "Bengaluru","Bhopal","Bhubaneswar","Bilaspur","Bikaner","Chandigarh","Chennai","Cherrapunji","Chikmagalur","Chitradurga",
      "Coimbatore","Coonoor","Cuttack","Daman","Dharamshala","Dibrugarh","Diu","Dehradun","Delhi","Dhanushkodi",
      "Dharwad","Durgapur","Gangtok","Gaya","Gokarna","Gulmarg","Guntur","Gurugram","Guwahati","Gwalior",
      "Hampi","Haridwar","Hassan","Hogenakkal","Hyderabad","Imphal","Indore","Itanagar","Jabalpur","Jaipur",
      "Jaisalmer","Jalandhar","Jammu","Jamnagar","Jamshedpur","Jodhpur","Jorhat","Kanchipuram","Kannur","Kanpur",
      "Kanyakumari","Karaikudi","Kargil","Kasaragod","Kochi","Kodaikanal","Kohima","Kolkata","Kollam","Konark",
      "Kota","Kozhikode","Kullu","Kurnool","Ladakh","Leh","Lucknow","Ludhiana","Madurai","Mahabalipuram",
      "Mangaluru","Manali","Matheran","Meerut","Mount Abu","Mumbai","Mussoorie","Munnar","Mysuru","Nagpur",
      "Nainital","Nashik","Navi Mumbai","New Tehri","Noida","Ooty","Orchha","Pahalgam","Palakkad","Panaji",
      "Panchgani","Patiala","Patna","Pelling","Pondicherry","Puducherry","Pune","Puri","Pushkar","Raipur",
      "Rameswaram","Ranchi","Ranikhet","Rishikesh","Sanchi","Shillong","Shimla","Shirdi","Silchar","Siliguri",
      "Srinagar","Surat","Tawang","Tezpur","Thanjavur","Thiruvananthapuram","Thrissur","Tiruchirappalli","Tirupati","Udaipur",
      "Ujjain","Vadodara","Varanasi","Varkala","Vijayawada","Visakhapatnam","Warangal","Wayanad","Yercaud","Ziro",
      "Alibaug","Bundi","Chamba","Chopta","Dhanaulti","Dholavira","Dooars","Dzukou Valley","Elephanta Island","Gandhinagar",
      "Haldwani","Hampi","Jibhi","Kausani","Khajuraho","Kutch","Lansdowne","Lonavala","Mandu","Mararikulam",
      "Mandarmani","Mawlynnong","Morni Hills","Pench","Ranthambore","Saputara","Sattal","Sawai Madhopur","Tadoba","Tirthan Valley",
      "Vijayanagara","Zanskar"
    ],
    Asia: [
      "Aba","Abu Dhabi","Almaty","Amman","Ankara","Aqaba","Baku","Bali","Bandung","Bangalore",
      "Bangkok","Beijing","Beirut","Bishkek","Boracay","Busan","Cebu","Chiang Mai","Chiang Rai","Colombo",
      "Da Nang","Davao","Doha","Dubai","Fukuoka","Hanoi","Ho Chi Minh City","Hong Kong","Hua Hin","Jaipur",
      "Jakarta","Jeddah","Jeju","Jerusalem","Kathmandu","Kandy","Karachi","Kathmandu Valley","Kochi","Kuala Lumpur",
      "Kyoto","Langkawi","Luang Prabang","Macau","Malacca","Male","Manila","Muscat","Nagoya","Nara",
      "Osaka","Phnom Penh","Phuket","Pokhara","Riyadh","Siem Reap","Singapore","Taipei","Tashkent","Tbilisi",
      "Tokyo","Ulaanbaatar","Vientiane","Yogyakarta"
    ],
    Europe: [
      "Aix-en-Provence","Amsterdam","Athens","Barcelona","Bath","Bergen","Berlin","Bern","Bologna","Bordeaux",
      "Bratislava","Bruges","Brussels","Budapest","Cappadocia","Copenhagen","Dubrovnik","Dublin","Edinburgh","Florence",
      "Frankfurt","Geneva","Ghent","Glasgow","Granada","Helsinki","Innsbruck","Interlaken","Istanbul","Krakow",
      "Lisbon","Liverpool","London","Lucerne","Madrid","Manchester","Milan","Munich","Naples","Nice",
      "Oslo","Oxford","Paris","Porto","Prague","Reykjavik","Riga","Rome","Salzburg","Santorini",
      "Seville","Sofia","Split","Stockholm","Tallinn","Venice","Vienna","Warsaw","Zagreb","Zurich"
    ],
    "North America": [
      "Atlanta","Austin","Boston","Calgary","Chicago","Dallas","Denver","Honolulu","Houston","Las Vegas",
      "Los Angeles","Miami","Montreal","Nashville","New Orleans","New York City","Orlando","Ottawa","Philadelphia","Phoenix",
      "Portland","Quebec City","San Diego","San Francisco","Seattle","Toronto","Vancouver","Washington DC","Yellowstone"
    ],
    "Latin America": [
      "Antigua Guatemala","Buenos Aires","Cancun","Cartagena","Cusco","Havana","La Paz","Lima","Mexico City","Montevideo",
      "Oaxaca","Panama City","Rio de Janeiro","Santiago","Sao Paulo"
    ],
    Africa: [
      "Accra","Addis Ababa","Cape Town","Cairo","Casablanca","Dakar","Johannesburg","Marrakech","Nairobi","Stone Town",
      "Tunis","Victoria Falls","Windhoek"
    ],
    Oceania: [
      "Auckland","Brisbane","Cairns","Christchurch","Melbourne","Perth","Queenstown","Sydney"
    ]
  };
  const records = [];
  for (const [region, names] of Object.entries(groups)) {
    for (const name of names) {
      records.push({ name, region, country: region === "India" ? "India" : null });
    }
  }
  const seen = new Set();
  window.TRAVLZI_DESTINATION_CATALOGUE = records.filter(item => {
    const key = item.name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (seen.has(key)) return false;
    seen.add(key);
    item.key = key;
    return true;
  });
})();