(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const STORE_KEY = "travlzi.trip.v1";
  const API_BASE = "https://fpaaenz7i5.execute-api.ap-south-1.amazonaws.com";
  const PRICING_API = API_BASE + "/api/pricing/estimate";
  const ITINERARY_API = API_BASE + "/api/itinerary";
  let sponsoredPartners = [];
  const today = new Date();
  const iso = date => { const d=new Date(date); return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10); };
  const addDays = (date,days) => { const d=new Date(date+"T12:00:00"); d.setDate(d.getDate()+days); return iso(d); };
  const dictionaries = {
    en: {home:"Home",essentials:"Travel essentials",language:"Language",talkToTravlzi:"Talk to Travlzi ↗",plannerEyebrow:"YOUR TRIP, YOUR WAY",introTitle:"Make room for",introEm:"the good stuff.",introSub:"Build a flexible itinerary, move things around, and see your trip take shape on the map.",setupEyebrow:"FIRST, THE BIG PICTURE",tripDetails:"Your trip details",destination:"Where are you going?",startingFrom:"Starting from",startDate:"Start date",endDate:"End date",travellers:"Travellers",travelStyle:"Travel style",budgetPerson:"Budget per person",buildItinerary:"Build my itinerary",formNote:"Your plan is saved in this browser. No account needed. Export it to share with your travel group.",itinerary:"YOUR ITINERARY",addActivity:"＋ Add activity",exportTrip:"↓ Export trip",print:"Print",tripDuration:"Trip duration",plannedActivities:"Planned activities",budgetPersonShort:"Budget tier",travelPace:"Travel pace",moveThings:"MOVE THINGS AROUND",dayByDay:"Your day-by-day plan",dragHint:"Use day arrows to swap full-day plans. Add or remove stops within each day",activityLibraryEyebrow:"DON'T MISS A GOOD IDEA",activityLibrary:"Available activities",libraryFor:"Explore ideas for",libraryNote:". Removing an activity from your plan won't remove it from this library.",daysUnit:"days",travellersUnit:"travellers",from:"from",balancedStyle:"A bit of everything",relaxedStyle:"Slow & relaxed",adventureStyle:"Adventure",cultureStyle:"Culture & food",familyStyle:"Family friendly",budgetStyle:"Budget conscious",searchActivities:"Search activities",searchPlaceholder:"Search places, food, nature…",addToWhichDay:"Add to day",filterCategory:"Category",allCategories:"All categories",attraction:"Attractions",food:"Food",nature:"Nature",culture:"Culture",stay:"Stay",transport:"Transport",freeTime:"Free time",maybeLater:"MAYBE LATER",ideasToFit:"Ideas to fit in",ideasNote:"Keep interesting places here until you decide where they belong.",keepItReal:"KEEP IT REAL",budgetSnapshot:"Budget snapshot",currency:"Currency",groupBudget:"Group budget allowance",plannedSpend:"Planned activity spend",plannedPerPerson:"Planned per person",leftPerPerson:"Left per person",dailyAllowance:"Daily allowance",budgetNote:"The whole-trip estimate includes return flights, accommodation, activities, meals, local transport and a flexibility buffer. All amounts are indicative.",seeBigPicture:"SEE THE BIG PICTURE",tripMap:"Trip map",plannedStop:"Planned stop",savedIdea:"Saved idea",needInspiration:"Need a little inspiration?",inspirationNote:"Try a slower day, add a local food stop, or leave space for an unexpected detour.",suggestTweak:"Suggest a tweak ↗",humanTouchEyebrow:"A LITTLE HELP GOES A LONG WAY",humanTouch:"Want a human touch?",humanTouchNote:"Travlzi can help turn your draft into a trip with thoughtful details.",makeItYours:"MAKE IT YOURS",activityName:"Activity or place name",shortNote:"Short note",day:"Day",time:"Time",category:"Category",estimatedCost:"Estimated cost per person",locationOptional:"Location (optional, for map)",keepAsIdea:"Keep as an idea",addToItinerary:"Add to itinerary",stop:"stop",stops:"stops",places:"places",added:"Added",addToDay:"Add to day",noActivities:"No activities match these filters.",activitySpend:"Activity spend",foodSpend:"Food",transportSpend:"Transport",staySpend:"Stay",experienceSpend:"Experiences",edit:"Edit",remove:"Remove",actualExpensesEyebrow:"REAL-WORLD SPENDING",actualExpensesTitle:"Track actual expenses",actualExpensesNote:"Log what your group actually pays. These amounts are separate from itinerary estimates.",expenseDescription:"What did you pay for?",expenseDescriptionPlaceholder:"e.g. Airport taxi",expenseCategory:"Category",expenseAmount:"Amount paid for everyone",expenseDate:"Date",addExpense:"＋ Add expense",actualSpendGroup:"Actual spend (group)",actualSpendPerPerson:"Actual per person",actualBudgetLeft:"Budget left (group)",noExpenses:"No expenses recorded yet.",removeExpense:"Remove expense",expensesCurrencyNote:"Enter the total paid for the group in the selected currency.",durationMinutes:"Estimated duration (minutes)",estimatedDayTime:"Estimated time",addToThisDay:"＋ Add to this day",swapFullDay:"Swap full-day plan",sameDayOnly:"Activities can only be reordered within their day. Use the day arrows to swap full-day plans.",daySwapped:"Full-day plans swapped."},
    hi: {home:"होम",essentials:"यात्रा की ज़रूरी चीज़ें",language:"भाषा",talkToTravlzi:"Travlzi से बात करें ↗",plannerEyebrow:"आपकी यात्रा, आपका अंदाज़",introTitle:"जगह बनाएं",introEm:"खास पलों के लिए।",introSub:"अपनी यात्रा योजना बनाएं, गतिविधियाँ बदलें और उन्हें नक्शे पर देखें।",setupEyebrow:"पहले यात्रा की जानकारी",tripDetails:"यात्रा का विवरण",destination:"कहाँ जाना है?",startingFrom:"कहाँ से शुरू करेंगे",startDate:"शुरुआत की तारीख",endDate:"अंतिम तारीख",travellers:"यात्री",travelStyle:"यात्रा का अंदाज़",budgetPerson:"प्रति व्यक्ति बजट",buildItinerary:"यात्रा योजना बनाएं",formNote:"आपकी योजना इस ब्राउज़र में सेव होती है। इसे डाउनलोड करके साझा करें।",itinerary:"आपकी यात्रा योजना",addActivity:"＋ गतिविधि जोड़ें",exportTrip:"↓ यात्रा निर्यात करें",print:"प्रिंट",tripDuration:"यात्रा की अवधि",plannedActivities:"नियोजित गतिविधियाँ",budgetPersonShort:"प्रति व्यक्ति बजट",travelPace:"यात्रा की गति",moveThings:"बदलकर देखें",dayByDay:"दिन के अनुसार योजना",dragHint:"↕ गतिविधियों को खींचकर क्रम बदलें",activityLibraryEyebrow:"और विकल्प खोजें",activityLibrary:"उपलब्ध गतिविधियाँ",libraryFor:"इनके लिए विकल्प देखें",libraryNote:". योजना से हटाने पर भी यह गतिविधि यहाँ उपलब्ध रहेगी।",daysUnit:"दिन",travellersUnit:"यात्री",from:"से",balancedStyle:"सब कुछ थोड़ा-थोड़ा",relaxedStyle:"आरामदायक",adventureStyle:"रोमांच",cultureStyle:"संस्कृति और भोजन",familyStyle:"परिवार के साथ",budgetStyle:"कम बजट",searchActivities:"गतिविधियाँ खोजें",searchPlaceholder:"स्थान, भोजन, प्रकृति खोजें…",addToWhichDay:"किस दिन जोड़ें",filterCategory:"श्रेणी",allCategories:"सभी श्रेणियाँ",attraction:"देखने की जगहें",food:"भोजन",nature:"प्रकृति",culture:"संस्कृति",stay:"ठहरना",transport:"यातायात",freeTime:"खाली समय",maybeLater:"बाद के लिए",ideasToFit:"बाद में शामिल करें",ideasNote:"जिन जगहों का फैसला नहीं हुआ, उन्हें यहाँ रखें।",keepItReal:"बजट पर नज़र",budgetSnapshot:"बजट का सार",currency:"मुद्रा",groupBudget:"सभी यात्रियों का कुल बजट",plannedSpend:"गतिविधियों का अनुमानित खर्च",plannedPerPerson:"प्रति व्यक्ति अनुमानित खर्च",leftPerPerson:"प्रति व्यक्ति शेष",dailyAllowance:"दैनिक उपलब्ध बजट",budgetNote:"गतिविधियों का खर्च प्रति व्यक्ति अनुमान है। खर्च बदलने पर यह सार अपने आप बदलेगा।",seeBigPicture:"नक्शे पर देखें",tripMap:"यात्रा का नक्शा",plannedStop:"योजना में शामिल",savedIdea:"सहेजा गया विचार",needInspiration:"कुछ नए विचार चाहिए?",inspirationNote:"आराम का समय रखें, स्थानीय भोजन आज़माएँ और अचानक मिलने वाले अनुभवों के लिए जगह छोड़ें।",suggestTweak:"एक सुझाव दें ↗",humanTouchEyebrow:"थोड़ी व्यक्तिगत मदद",humanTouch:"व्यक्तिगत मदद चाहिए?",humanTouchNote:"Travlzi आपकी योजना को खास अनुभवों वाली यात्रा में बदलने में मदद कर सकता है।",makeItYours:"अपनी पसंद से बदलें",activityName:"गतिविधि या जगह का नाम",shortNote:"छोटा विवरण",day:"दिन",time:"समय",category:"श्रेणी",estimatedCost:"प्रति व्यक्ति अनुमानित खर्च",locationOptional:"स्थान (नक्शे के लिए वैकल्पिक)",keepAsIdea:"विचार के रूप में रखें",addToItinerary:"योजना में जोड़ें",stop:"जगह",stops:"जगहें",places:"जगहें",added:"जोड़ा गया",addToDay:"दिन में जोड़ें",noActivities:"इन फ़िल्टर में कोई गतिविधि नहीं मिली।",activitySpend:"गतिविधियों का खर्च",foodSpend:"भोजन",transportSpend:"यातायात",staySpend:"ठहरना",experienceSpend:"अनुभव",edit:"बदलें",remove:"हटाएँ"},
    kn: {home:"ಮುಖಪುಟ",essentials:"ಪ್ರಯಾಣದ ಅಗತ್ಯ ವಸ್ತುಗಳು",language:"ಭಾಷೆ",talkToTravlzi:"Travlzi ಜೊತೆ ಮಾತನಾಡಿ ↗",plannerEyebrow:"ನಿಮ್ಮ ಪ್ರವಾಸ, ನಿಮ್ಮ ಶೈಲಿ",introTitle:"ಸ್ಥಳ ಬಿಡಿ",introEm:"ಸುಂದರ ಕ್ಷಣಗಳಿಗೆ.",introSub:"ನಿಮ್ಮ ಪ್ರವಾಸ ಯೋಜಿಸಿ, ಚಟುವಟಿಕೆಗಳನ್ನು ಬದಲಿಸಿ, ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ.",setupEyebrow:"ಮೊದಲು ಪ್ರವಾಸದ ವಿವರಗಳು",tripDetails:"ಪ್ರವಾಸದ ವಿವರಗಳು",destination:"ಎಲ್ಲಿಗೆ ಹೋಗುತ್ತೀರಿ?",startingFrom:"ಪ್ರಾರಂಭಿಸುವ ಸ್ಥಳ",startDate:"ಪ್ರಾರಂಭ ದಿನಾಂಕ",endDate:"ಅಂತಿಮ ದಿನಾಂಕ",travellers:"ಪ್ರಯಾಣಿಕರು",travelStyle:"ಪ್ರವಾಸದ ಶೈಲಿ",budgetPerson:"ಪ್ರತಿ ವ್ಯಕ್ತಿಯ ಬಜೆಟ್",buildItinerary:"ನನ್ನ ಪ್ರವಾಸ ಯೋಜಿಸಿ",formNote:"ನಿಮ್ಮ ಯೋಜನೆ ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಉಳಿಯುತ್ತದೆ. ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ ಹಂಚಿಕೊಳ್ಳಬಹುದು.",itinerary:"ನಿಮ್ಮ ಪ್ರವಾಸ ಯೋಜನೆ",addActivity:"＋ ಚಟುವಟಿಕೆ ಸೇರಿಸಿ",exportTrip:"↓ ಪ್ರವಾಸ ರಫ್ತು",print:"ಮುದ್ರಿಸಿ",tripDuration:"ಪ್ರವಾಸದ ಅವಧಿ",plannedActivities:"ಯೋಜಿತ ಚಟುವಟಿಕೆಗಳು",budgetPersonShort:"ಪ್ರತಿ ವ್ಯಕ್ತಿಯ ಬಜೆಟ್",travelPace:"ಪ್ರವಾಸದ ವೇಗ",moveThings:"ಬದಲಿಸಿ ನೋಡಿ",dayByDay:"ದಿನವಾರು ಯೋಜನೆ",dragHint:"↕ ಎಳೆದು ಕ್ರಮ ಬದಲಿಸಿ",activityLibraryEyebrow:"ಇನ್ನಷ್ಟು ಆಯ್ಕೆಗಳು",activityLibrary:"ಲಭ್ಯವಿರುವ ಚಟುವಟಿಕೆಗಳು",libraryFor:"ಇದಕ್ಕಾಗಿ ಆಯ್ಕೆಗಳನ್ನು ನೋಡಿ",libraryNote:". ಯೋಜನೆಯಿಂದ ತೆಗೆದರೂ ಇದು ಇಲ್ಲಿ ಲಭ್ಯವಿರುತ್ತದೆ.",daysUnit:"ದಿನಗಳು",travellersUnit:"ಪ್ರಯಾಣಿಕರು",from:"ಇಂದ",balancedStyle:"ಎಲ್ಲದರ ಸ್ವಲ್ಪ",relaxedStyle:"ನಿಧಾನ ಮತ್ತು ಆರಾಮ",adventureStyle:"ಸಾಹಸ",cultureStyle:"ಸಂಸ್ಕೃತಿ ಮತ್ತು ಆಹಾರ",familyStyle:"ಕುಟುಂಬ ಸ್ನೇಹಿ",budgetStyle:"ಕಡಿಮೆ ವೆಚ್ಚ",searchActivities:"ಚಟುವಟಿಕೆ ಹುಡುಕಿ",searchPlaceholder:"ಸ್ಥಳ, ಆಹಾರ, ಪ್ರಕೃತಿ ಹುಡುಕಿ…",addToWhichDay:"ಯಾವ ದಿನ ಸೇರಿಸಬೇಕು",filterCategory:"ವರ್ಗ",allCategories:"ಎಲ್ಲಾ ವರ್ಗಗಳು",attraction:"ನೋಡುವ ಸ್ಥಳಗಳು",food:"ಆಹಾರ",nature:"ಪ್ರಕೃತಿ",culture:"ಸಂಸ್ಕೃತಿ",stay:"ವಸತಿ",transport:"ಸಾರಿಗೆ",freeTime:"ವಿರಾಮ ಸಮಯ",maybeLater:"ನಂತರಕ್ಕೆ",ideasToFit:"ನಂತರ ಸೇರಿಸುವ ವಿಚಾರಗಳು",ideasNote:"ಇನ್ನೂ ನಿರ್ಧರಿಸದ ಸ್ಥಳಗಳನ್ನು ಇಲ್ಲಿ ಇಡಿ.",keepItReal:"ಬಜೆಟ್ ಗಮನಿಸಿ",budgetSnapshot:"ಬಜೆಟ್ ವಿವರ",currency:"ಕರೆನ್ಸಿ",groupBudget:"ಎಲ್ಲರ ಒಟ್ಟು ಬಜೆಟ್",plannedSpend:"ಚಟುವಟಿಕೆಗಳ ಅಂದಾಜು ವೆಚ್ಚ",plannedPerPerson:"ಪ್ರತಿ ವ್ಯಕ್ತಿಯ ಅಂದಾಜು ವೆಚ್ಚ",leftPerPerson:"ಪ್ರತಿ ವ್ಯಕ್ತಿಗೆ ಉಳಿದ ಮೊತ್ತ",dailyAllowance:"ದೈನಂದಿನ ಉಳಿಕೆ",budgetNote:"ಚಟುವಟಿಕೆಗಳ ವೆಚ್ಚ ಪ್ರತಿ ವ್ಯಕ್ತಿಗೆ ಅಂದಾಜು. ವೆಚ್ಚ ಬದಲಿಸಿದಾಗ ಈ ವಿವರ ತಾನೇ ಬದಲಾಗುತ್ತದೆ.",seeBigPicture:"ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ",tripMap:"ಪ್ರವಾಸದ ನಕ್ಷೆ",plannedStop:"ಯೋಜಿತ ಸ್ಥಳ",savedIdea:"ಉಳಿಸಿದ ಆಲೋಚನೆ",needInspiration:"ಹೊಸ ಆಲೋಚನೆ ಬೇಕೇ?",inspirationNote:"ಸ್ವಲ್ಪ ವಿಶ್ರಾಂತಿ, ಸ್ಥಳೀಯ ಆಹಾರ ಮತ್ತು ಅನಿರೀಕ್ಷಿತ ಅನುಭವಗಳಿಗೆ ಸಮಯ ಬಿಡಿ.",suggestTweak:"ಸಲಹೆ ನೀಡಿ ↗",humanTouchEyebrow:"ವೈಯಕ್ತಿಕ ಸಹಾಯ",humanTouch:"ವೈಯಕ್ತಿಕ ನೆರವು ಬೇಕೇ?",humanTouchNote:"ನಿಮ್ಮ ಕರಡು ಯೋಜನೆಯನ್ನು ವಿಶೇಷ ಪ್ರವಾಸವನ್ನಾಗಿ ಮಾಡಲು Travlzi ಸಹಾಯ ಮಾಡುತ್ತದೆ.",makeItYours:"ನಿಮ್ಮ ಇಷ್ಟಕ್ಕೆ ಬದಲಿಸಿ",activityName:"ಚಟುವಟಿಕೆ ಅಥವಾ ಸ್ಥಳದ ಹೆಸರು",shortNote:"ಸಣ್ಣ ಟಿಪ್ಪಣಿ",day:"ದಿನ",time:"ಸಮಯ",category:"ವರ್ಗ",estimatedCost:"ಪ್ರತಿ ವ್ಯಕ್ತಿಗೆ ಅಂದಾಜು ವೆಚ್ಚ",locationOptional:"ಸ್ಥಳ (ನಕ್ಷೆಗೆ ಐಚ್ಛಿಕ)",keepAsIdea:"ಆಲೋಚನೆಯಾಗಿ ಉಳಿಸಿ",addToItinerary:"ಯೋಜನೆಗೆ ಸೇರಿಸಿ",stop:"ಸ್ಥಳ",stops:"ಸ್ಥಳಗಳು",places:"ಸ್ಥಳಗಳು",added:"ಸೇರಿಸಲಾಗಿದೆ",addToDay:"ದಿನಕ್ಕೆ ಸೇರಿಸಿ",noActivities:"ಈ ಆಯ್ಕೆಗಳಿಗೆ ಚಟುವಟಿಕೆಗಳಿಲ್ಲ.",activitySpend:"ಚಟುವಟಿಕೆ ವೆಚ್ಚ",foodSpend:"ಆಹಾರ",transportSpend:"ಸಾರಿಗೆ",staySpend:"ವಸತಿ",experienceSpend:"ಅನುಭವಗಳು",edit:"ತಿದ್ದು",remove:"ತೆಗೆದುಹಾಕಿ"},
    ta: {home:"முகப்பு",essentials:"பயண அத்தியாவசியங்கள்",language:"மொழி",talkToTravlzi:"Travlzi-யுடன் பேசுங்கள் ↗",plannerEyebrow:"உங்கள் பயணம், உங்கள் விருப்பம்",introTitle:"இடம் ஒதுக்குங்கள்",introEm:"நல்ல அனுபவங்களுக்கு.",introSub:"பயணத் திட்டத்தை உருவாக்கி, செயல்பாடுகளை மாற்றி, வரைபடத்தில் பாருங்கள்.",setupEyebrow:"முதலில் பயண விவரங்கள்",tripDetails:"பயண விவரங்கள்",destination:"எங்கு செல்கிறீர்கள்?",startingFrom:"புறப்படும் இடம்",startDate:"தொடக்க தேதி",endDate:"முடிவு தேதி",travellers:"பயணிகள்",travelStyle:"பயண வகை",budgetPerson:"ஒருவருக்கான பட்ஜெட்",buildItinerary:"என் பயணத் திட்டத்தை உருவாக்கு",formNote:"உங்கள் திட்டம் இந்த உலாவியில் சேமிக்கப்படும். பதிவிறக்கம் செய்து பகிரலாம்.",itinerary:"உங்கள் பயணத் திட்டம்",addActivity:"＋ செயல்பாட்டைச் சேர்",exportTrip:"↓ பயணத்தை ஏற்றுமதி செய்",print:"அச்சிடு",tripDuration:"பயண காலம்",plannedActivities:"திட்டமிட்ட செயல்பாடுகள்",budgetPersonShort:"ஒருவருக்கான பட்ஜெட்",travelPace:"பயண வேகம்",moveThings:"மாற்றிப் பாருங்கள்",dayByDay:"நாள் வாரியான திட்டம்",dragHint:"↕ இழுத்து வரிசையை மாற்றுங்கள்",activityLibraryEyebrow:"மேலும் யோசனைகள்",activityLibrary:"கிடைக்கும் செயல்பாடுகள்",libraryFor:"இதற்கான யோசனைகள்",libraryNote:". திட்டத்திலிருந்து நீக்கினாலும் இங்கே கிடைக்கும்.",daysUnit:"நாட்கள்",travellersUnit:"பயணிகள்",from:"இருந்து",balancedStyle:"கொஞ்சம் எல்லாம்",relaxedStyle:"மெதுவான ஓய்வு",adventureStyle:"சாகசம்",cultureStyle:"கலாசாரம் மற்றும் உணவு",familyStyle:"குடும்பத்திற்கு ஏற்றது",budgetStyle:"குறைந்த செலவு",searchActivities:"செயல்பாடுகளைத் தேடு",searchPlaceholder:"இடங்கள், உணவு, இயற்கை தேடு…",addToWhichDay:"எந்த நாளில் சேர்க்க?",filterCategory:"வகை",allCategories:"அனைத்து வகைகள்",attraction:"பார்க்க வேண்டிய இடங்கள்",food:"உணவு",nature:"இயற்கை",culture:"கலாசாரம்",stay:"தங்குமிடம்",transport:"போக்குவரத்து",freeTime:"ஓய்வு நேரம்",maybeLater:"பிறகு பார்க்க",ideasToFit:"பிறகு சேர்க்கும் யோசனைகள்",ideasNote:"இன்னும் முடிவு செய்யாத இடங்களை இங்கே வைத்துக்கொள்ளுங்கள்.",keepItReal:"பட்ஜெட்டை கவனியுங்கள்",budgetSnapshot:"பட்ஜெட் விவரம்",currency:"நாணயம்",groupBudget:"அனைவருக்குமான மொத்த பட்ஜெட்",plannedSpend:"திட்டமிட்ட செயல்பாட்டு செலவு",plannedPerPerson:"ஒருவருக்கான திட்டமிட்ட செலவு",leftPerPerson:"ஒருவருக்கு மீதம்",dailyAllowance:"தினசரி மீதம்",budgetNote:"செயல்பாட்டு செலவுகள் ஒருவருக்கான மதிப்பீடுகள். செலவை மாற்றினால் இந்த விவரம் தானாக மாறும்.",seeBigPicture:"வரைபடத்தில் பாருங்கள்",tripMap:"பயண வரைபடம்",plannedStop:"திட்டமிட்ட இடம்",savedIdea:"சேமித்த யோசனை",needInspiration:"புதிய யோசனை வேண்டுமா?",inspirationNote:"ஓய்வு நேரம், உள்ளூர் உணவு, எதிர்பாராத அனுபவங்களுக்கு இடம் விடுங்கள்.",suggestTweak:"ஒரு யோசனை கூறு ↗",humanTouchEyebrow:"தனிப்பட்ட உதவி",humanTouch:"தனிப்பட்ட உதவி வேண்டுமா?",humanTouchNote:"உங்கள் திட்டத்தை சிறப்பான பயணமாக மாற்ற Travlzi உதவும்.",makeItYours:"உங்கள் விருப்பப்படி மாற்றுங்கள்",activityName:"செயல்பாடு அல்லது இடத்தின் பெயர்",shortNote:"சிறு குறிப்பு",day:"நாள்",time:"நேரம்",category:"வகை",estimatedCost:"ஒருவருக்கான மதிப்பிடப்பட்ட செலவு",locationOptional:"இடம் (வரைபடத்திற்கான விருப்பம்)",keepAsIdea:"யோசனையாக சேமி",addToItinerary:"திட்டத்தில் சேர்",stop:"இடம்",stops:"இடங்கள்",places:"இடங்கள்",added:"சேர்க்கப்பட்டது",addToDay:"நாளில் சேர்",noActivities:"இந்த வடிகட்டியில் செயல்பாடுகள் இல்லை.",activitySpend:"செயல்பாட்டு செலவு",foodSpend:"உணவு",transportSpend:"போக்குவரத்து",staySpend:"தங்குமிடம்",experienceSpend:"அனுபவங்கள்",edit:"திருத்து",remove:"நீக்கு"},
    te: {home:"హోమ్",essentials:"ప్రయాణ అవసరాలు",language:"భాష",talkToTravlzi:"Travlziతో మాట్లాడండి ↗",plannerEyebrow:"మీ ప్రయాణం, మీ ఇష్టం",introTitle:"కొంత సమయం ఉంచండి",introEm:"మంచి అనుభవాల కోసం.",introSub:"ప్రయాణ ప్రణాళిక రూపొందించండి, కార్యక్రమాలను మార్చండి, మ్యాప్‌లో చూడండి.",setupEyebrow:"ముందుగా ప్రయాణ వివరాలు",tripDetails:"ప్రయాణ వివరాలు",destination:"ఎక్కడికి వెళ్తున్నారు?",startingFrom:"ప్రారంభ స్థలం",startDate:"ప్రారంభ తేదీ",endDate:"ముగింపు తేదీ",travellers:"ప్రయాణికులు",travelStyle:"ప్రయాణ శైలి",budgetPerson:"ఒక్కొక్కరి బడ్జెట్",buildItinerary:"నా ప్రయాణ ప్రణాళిక రూపొందించు",formNote:"మీ ప్రణాళిక ఈ బ్రౌజర్‌లో సేవ్ అవుతుంది. డౌన్‌లోడ్ చేసి పంచుకోవచ్చు.",itinerary:"మీ ప్రయాణ ప్రణాళిక",addActivity:"＋ కార్యక్రమం చేర్చు",exportTrip:"↓ ప్రయాణాన్ని ఎగుమతి",print:"ప్రింట్",tripDuration:"ప్రయాణ వ్యవధి",plannedActivities:"ప్రణాళిక చేసిన కార్యక్రమాలు",budgetPersonShort:"ఒక్కొక్కరి బడ్జెట్",travelPace:"ప్రయాణ వేగం",moveThings:"మార్చి చూడండి",dayByDay:"రోజువారీ ప్రణాళిక",dragHint:"↕ లాగి క్రమాన్ని మార్చండి",activityLibraryEyebrow:"మరిన్ని ఆలోచనలు",activityLibrary:"అందుబాటులో ఉన్న కార్యక్రమాలు",libraryFor:"వీటి కోసం ఆలోచనలు",libraryNote:". ప్రణాళిక నుంచి తొలగించినా ఇక్కడ అందుబాటులో ఉంటుంది.",daysUnit:"రోజులు",travellersUnit:"ప్రయాణికులు",from:"నుంచి",balancedStyle:"అన్ని రకాల అనుభవాలు",relaxedStyle:"నెమ్మదిగా, ప్రశాంతంగా",adventureStyle:"సాహసం",cultureStyle:"సంస్కృతి మరియు ఆహారం",familyStyle:"కుటుంబానికి అనుకూలం",budgetStyle:"తక్కువ బడ్జెట్",searchActivities:"కార్యక్రమాలు వెతకండి",searchPlaceholder:"ప్రదేశాలు, ఆహారం, ప్రకృతి వెతకండి…",addToWhichDay:"ఏ రోజుకు చేర్చాలి",filterCategory:"వర్గం",allCategories:"అన్ని వర్గాలు",attraction:"చూడదగిన ప్రదేశాలు",food:"ఆహారం",nature:"ప్రకృతి",culture:"సంస్కృతి",stay:"వసతి",transport:"రవాణా",freeTime:"ఖాళీ సమయం",maybeLater:"తర్వాత చూద్దాం",ideasToFit:"తర్వాత చేర్చే ఆలోచనలు",ideasNote:"ఇంకా నిర్ణయించని ప్రదేశాలను ఇక్కడ ఉంచండి.",keepItReal:"బడ్జెట్‌పై దృష్టి",budgetSnapshot:"బడ్జెట్ వివరాలు",currency:"కరెన్సీ",groupBudget:"అందరి మొత్తం బడ్జెట్",plannedSpend:"కార్యక్రమాల అంచనా ఖర్చు",plannedPerPerson:"ఒక్కొక్కరి అంచనా ఖర్చు",leftPerPerson:"ఒక్కొక్కరికి మిగిలినది",dailyAllowance:"రోజువారీ మిగులు",budgetNote:"కార్యక్రమ ఖర్చులు ఒక్కొక్కరికి అంచనా. ఖర్చు మార్చితే ఈ వివరాలు మారతాయి.",seeBigPicture:"మ్యాప్‌లో చూడండి",tripMap:"ప్రయాణ మ్యాప్",plannedStop:"ప్రణాళికలోని ప్రదేశం",savedIdea:"సేవ్ చేసిన ఆలోచన",needInspiration:"కొత్త ఆలోచన కావాలా?",inspirationNote:"విశ్రాంతి, స్థానిక ఆహారం, అనుకోని అనుభవాలకు సమయం ఉంచండి.",suggestTweak:"ఒక సూచన ఇవ్వు ↗",humanTouchEyebrow:"వ్యక్తిగత సహాయం",humanTouch:"వ్యక్తిగత సహాయం కావాలా?",humanTouchNote:"మీ డ్రాఫ్ట్‌ను ప్రత్యేకమైన ప్రయాణంగా మార్చడంలో Travlzi సహాయపడుతుంది.",makeItYours:"మీకు నచ్చినట్లు మార్చండి",activityName:"కార్యక్రమం లేదా ప్రదేశం పేరు",shortNote:"చిన్న గమనిక",day:"రోజు",time:"సమయం",category:"వర్గం",estimatedCost:"ఒక్కొక్కరి అంచనా ఖర్చు",locationOptional:"ప్రదేశం (మ్యాప్ కోసం ఐచ్ఛికం)",keepAsIdea:"ఆలోచనగా ఉంచు",addToItinerary:"ప్రణాళికలో చేర్చు",stop:"ప్రదేశం",stops:"ప్రదేశాలు",places:"ప్రదేశాలు",added:"చేర్చబడింది",addToDay:"రోజుకు చేర్చు",noActivities:"ఈ ఫిల్టర్‌లలో కార్యక్రమాలు లేవు.",activitySpend:"కార్యక్రమ ఖర్చు",foodSpend:"ఆహారం",transportSpend:"రవాణా",staySpend:"వసతి",experienceSpend:"అనుభవాలు",edit:"మార్చు",remove:"తొలగించు"},
    ml: {home:"ഹോം",essentials:"യാത്രാ അവശ്യവസ്തുക്കൾ",language:"ഭാഷ",talkToTravlzi:"Travlzi-യോട് സംസാരിക്കുക ↗",plannerEyebrow:"നിങ്ങളുടെ യാത്ര, നിങ്ങളുടെ രീതി",introTitle:"കുറച്ച് ഇടം വയ്ക്കൂ",introEm:"നല്ല അനുഭവങ്ങൾക്കായി.",introSub:"യാത്രാ പദ്ധതി തയ്യാറാക്കി പ്രവർത്തനങ്ങൾ മാറ്റി മാപ്പിൽ കാണൂ.",setupEyebrow:"ആദ്യം യാത്രാ വിവരങ്ങൾ",tripDetails:"യാത്രാ വിവരങ്ങൾ",destination:"എവിടേക്കാണ് പോകുന്നത്?",startingFrom:"പുറപ്പെടുന്ന സ്ഥലം",startDate:"ആരംഭ തീയതി",endDate:"അവസാന തീയതി",travellers:"യാത്രക്കാർ",travelStyle:"യാത്രാ ശൈലി",budgetPerson:"ഒരാൾക്കുള്ള ബജറ്റ്",buildItinerary:"എന്റെ യാത്രാ പദ്ധതി തയ്യാറാക്കുക",formNote:"നിങ്ങളുടെ പദ്ധതി ഈ ബ്രൗസറിൽ സൂക്ഷിക്കും. ഡൗൺലോഡ് ചെയ്ത് പങ്കിടാം.",itinerary:"നിങ്ങളുടെ യാത്രാ പദ്ധതി",addActivity:"＋ പ്രവർത്തനം ചേർക്കുക",exportTrip:"↓ യാത്ര എക്സ്പോർട്ട് ചെയ്യുക",print:"പ്രിന്റ്",tripDuration:"യാത്രാ ദൈർഘ്യം",plannedActivities:"ആസൂത്രണം ചെയ്ത പ്രവർത്തനങ്ങൾ",budgetPersonShort:"ഒരാൾക്കുള്ള ബജറ്റ്",travelPace:"യാത്രയുടെ വേഗം",moveThings:"മാറ്റി ക്രമീകരിക്കുക",dayByDay:"ദിവസം തിരിച്ചുള്ള പദ്ധതി",dragHint:"↕ വലിച്ച് ക്രമം മാറ്റുക",activityLibraryEyebrow:"കൂടുതൽ ആശയങ്ങൾ",activityLibrary:"ലഭ്യമായ പ്രവർത്തനങ്ങൾ",libraryFor:"ഇതിനായുള്ള ആശയങ്ങൾ",libraryNote:". പദ്ധതിയിൽ നിന്ന് നീക്കിയാലും ഇവിടെ ലഭ്യമായിരിക്കും.",daysUnit:"ദിവസങ്ങൾ",travellersUnit:"യാത്രക്കാർ",from:"ൽ നിന്ന്",balancedStyle:"എല്ലാം കുറച്ച്",relaxedStyle:"വിശ്രമത്തോടെ",adventureStyle:"സാഹസികം",cultureStyle:"സംസ്കാരവും ഭക്ഷണവും",familyStyle:"കുടുംബ സൗഹൃദം",budgetStyle:"കുറഞ്ഞ ചെലവ്",searchActivities:"പ്രവർത്തനങ്ങൾ തിരയുക",searchPlaceholder:"സ്ഥലങ്ങൾ, ഭക്ഷണം, പ്രകൃതി തിരയുക…",addToWhichDay:"ഏത് ദിവസത്തിൽ ചേർക്കണം",filterCategory:"വിഭാഗം",allCategories:"എല്ലാ വിഭാഗങ്ങളും",attraction:"കാണേണ്ട സ്ഥലങ്ങൾ",food:"ഭക്ഷണം",nature:"പ്രകൃതി",culture:"സംസ്കാരം",stay:"താമസം",transport:"ഗതാഗതം",freeTime:"ഒഴിവുസമയം",maybeLater:"പിന്നീട്",ideasToFit:"പിന്നീട് ചേർക്കാനുള്ള ആശയങ്ങൾ",ideasNote:"തീരുമാനിക്കാത്ത സ്ഥലങ്ങൾ ഇവിടെ സൂക്ഷിക്കുക.",keepItReal:"ബജറ്റ് ശ്രദ്ധിക്കുക",budgetSnapshot:"ബജറ്റ് സംഗ്രഹം",currency:"നാണയം",groupBudget:"എല്ലാവർക്കുമുള്ള ആകെ ബജറ്റ്",plannedSpend:"പ്രവർത്തനങ്ങളുടെ കണക്കാക്കിയ ചെലവ്",plannedPerPerson:"ഒരാൾക്കുള്ള കണക്കാക്കിയ ചെലവ്",leftPerPerson:"ഒരാൾക്ക് ശേഷിക്കുന്നത്",dailyAllowance:"ദിവസേന ശേഷിക്കുന്നത്",budgetNote:"പ്രവർത്തനച്ചെലവ് ഒരാൾക്കുള്ള കണക്കാണ്. ചെലവ് മാറ്റുമ്പോൾ സംഗ്രഹം പുതുക്കും.",seeBigPicture:"മാപ്പിൽ കാണുക",tripMap:"യാത്രാ മാപ്പ്",plannedStop:"പദ്ധതിയിലുള്ള സ്ഥലം",savedIdea:"സൂക്ഷിച്ച ആശയം",needInspiration:"പുതിയ ആശയം വേണോ?",inspirationNote:"വിശ്രമത്തിനും പ്രാദേശിക ഭക്ഷണത്തിനും അപ്രതീക്ഷിത അനുഭവങ്ങൾക്കും സമയം മാറ്റിവയ്ക്കുക.",suggestTweak:"ഒരു നിർദ്ദേശം ↗",humanTouchEyebrow:"വ്യക്തിപരമായ സഹായം",humanTouch:"വ്യക്തിപരമായ സഹായം വേണോ?",humanTouchNote:"നിങ്ങളുടെ കരട് യാത്രയെ മനോഹരമായ അനുഭവമാക്കാൻ Travlzi സഹായിക്കും.",makeItYours:"നിങ്ങളുടെ ഇഷ്ടത്തിന് മാറ്റുക",activityName:"പ്രവർത്തനത്തിന്റെ അല്ലെങ്കിൽ സ്ഥലത്തിന്റെ പേര്",shortNote:"ചെറിയ കുറിപ്പ്",day:"ദിവസം",time:"സമയം",category:"വിഭാഗം",estimatedCost:"ഒരാൾക്കുള്ള കണക്കാക്കിയ ചെലവ്",locationOptional:"സ്ഥലം (മാപ്പിനായി ഐച്ഛികം)",keepAsIdea:"ആശയമായി സൂക്ഷിക്കുക",addToItinerary:"പദ്ധതിയിൽ ചേർക്കുക",stop:"സ്ഥലം",stops:"സ്ഥലങ്ങൾ",places:"സ്ഥലങ്ങൾ",added:"ചേർത്തു",addToDay:"ദിവസത്തിൽ ചേർക്കുക",noActivities:"ഈ ഫിൽട്ടറിൽ പ്രവർത്തനങ്ങളില്ല.",activitySpend:"പ്രവർത്തന ചെലവ്",foodSpend:"ഭക്ഷണം",transportSpend:"ഗതാഗതം",staySpend:"താമസം",experienceSpend:"അനുഭവങ്ങൾ",edit:"തിരുത്തുക",remove:"നീക്കം ചെയ്യുക"},
    mr: {home:"मुख्यपृष्ठ",essentials:"प्रवासासाठी आवश्यक वस्तू",language:"भाषा",talkToTravlzi:"Travlzi शी बोला ↗",plannerEyebrow:"तुमचा प्रवास, तुमच्या पद्धतीने",introTitle:"थोडी जागा ठेवा",introEm:"सुंदर अनुभवांसाठी.",introSub:"प्रवासाचे नियोजन करा, उपक्रम बदला आणि नकाशावर पहा.",setupEyebrow:"सुरुवातीला प्रवासाची माहिती",tripDetails:"प्रवासाचा तपशील",destination:"कुठे जाणार आहात?",startingFrom:"सुरुवातीचे ठिकाण",startDate:"प्रारंभ तारीख",endDate:"शेवटची तारीख",travellers:"प्रवासी",travelStyle:"प्रवासाची शैली",budgetPerson:"प्रति व्यक्ती बजेट",buildItinerary:"माझा प्रवास आराखडा तयार करा",formNote:"तुमचा आराखडा या ब्राउझरमध्ये जतन होतो. डाउनलोड करून शेअर करा.",itinerary:"तुमचा प्रवास आराखडा",addActivity:"＋ उपक्रम जोडा",exportTrip:"↓ प्रवास निर्यात करा",print:"प्रिंट",tripDuration:"प्रवासाचा कालावधी",plannedActivities:"नियोजित उपक्रम",budgetPersonShort:"प्रति व्यक्ती बजेट",travelPace:"प्रवासाचा वेग",moveThings:"बदल करून पहा",dayByDay:"दिवसानुसार आराखडा",dragHint:"↕ ओढून क्रम बदला",activityLibraryEyebrow:"आणखी कल्पना",activityLibrary:"उपलब्ध उपक्रम",libraryFor:"यासाठी कल्पना पहा",libraryNote:". आराखड्यातून काढले तरी येथे उपलब्ध राहील.",daysUnit:"दिवस",travellersUnit:"प्रवासी",from:"पासून",balancedStyle:"सगळ्याचा थोडा अनुभव",relaxedStyle:"निवांत",adventureStyle:"साहसी",cultureStyle:"संस्कृती आणि खाद्य",familyStyle:"कुटुंबासाठी योग्य",budgetStyle:"कमी बजेट",searchActivities:"उपक्रम शोधा",searchPlaceholder:"ठिकाणे, खाद्यपदार्थ, निसर्ग शोधा…",addToWhichDay:"कोणत्या दिवशी जोडायचे",filterCategory:"प्रकार",allCategories:"सर्व प्रकार",attraction:"प्रेक्षणीय स्थळे",food:"अन्न",nature:"निसर्ग",culture:"संस्कृती",stay:"निवास",transport:"वाहतूक",freeTime:"मोकळा वेळ",maybeLater:"नंतरसाठी",ideasToFit:"नंतर समाविष्ट करण्याच्या कल्पना",ideasNote:"अजून ठरवलेली नसलेली ठिकाणे येथे ठेवा.",keepItReal:"बजेट लक्षात ठेवा",budgetSnapshot:"बजेटचा आढावा",currency:"चलन",groupBudget:"सर्वांसाठी एकूण बजेट",plannedSpend:"उपक्रमांचा अंदाजे खर्च",plannedPerPerson:"प्रति व्यक्ती नियोजित खर्च",leftPerPerson:"प्रति व्यक्ती शिल्लक",dailyAllowance:"दररोजची शिल्लक",budgetNote:"उपक्रमांचा खर्च प्रति व्यक्ती अंदाजे आहे. खर्च बदलल्यास हा आढावा आपोआप बदलेल.",seeBigPicture:"नकाशावर पहा",tripMap:"प्रवासाचा नकाशा",plannedStop:"नियोजित ठिकाण",savedIdea:"जतन केलेली कल्पना",needInspiration:"नवीन कल्पना हवी आहे?",inspirationNote:"विश्रांती, स्थानिक खाद्यपदार्थ आणि अनपेक्षित अनुभवांसाठी वेळ ठेवा.",suggestTweak:"एक सूचना द्या ↗",humanTouchEyebrow:"वैयक्तिक मदत",humanTouch:"वैयक्तिक मदत हवी आहे?",humanTouchNote:"तुमच्या आराखड्याला खास प्रवासात बदलण्यासाठी Travlzi मदत करू शकते.",makeItYours:"तुमच्या आवडीनुसार बदला",activityName:"उपक्रम किंवा ठिकाणाचे नाव",shortNote:"छोटी नोंद",day:"दिवस",time:"वेळ",category:"प्रकार",estimatedCost:"प्रति व्यक्ती अंदाजे खर्च",locationOptional:"ठिकाण (नकाशासाठी ऐच्छिक)",keepAsIdea:"कल्पना म्हणून ठेवा",addToItinerary:"आराखड्यात जोडा",stop:"ठिकाण",stops:"ठिकाणे",places:"ठिकाणे",added:"जोडले",addToDay:"दिवसात जोडा",noActivities:"या फिल्टरमध्ये उपक्रम नाहीत.",activitySpend:"उपक्रमांचा खर्च",foodSpend:"अन्न",transportSpend:"वाहतूक",staySpend:"निवास",experienceSpend:"अनुभव",edit:"बदला",remove:"काढा"},
    bn: {home:"হোম",essentials:"ভ্রমণের প্রয়োজনীয় জিনিস",language:"ভাষা",talkToTravlzi:"Travlzi-র সঙ্গে কথা বলুন ↗",plannerEyebrow:"আপনার ভ্রমণ, আপনার পছন্দে",introTitle:"একটু সময় রাখুন",introEm:"ভালো অভিজ্ঞতার জন্য।",introSub:"ভ্রমণের পরিকল্পনা তৈরি করুন, কাজের ক্রম বদলান এবং মানচিত্রে দেখুন।",setupEyebrow:"প্রথমে ভ্রমণের বিবরণ",tripDetails:"ভ্রমণের বিবরণ",destination:"কোথায় যাচ্ছেন?",startingFrom:"শুরুর স্থান",startDate:"শুরুর তারিখ",endDate:"শেষের তারিখ",travellers:"ভ্রমণকারী",travelStyle:"ভ্রমণের ধরন",budgetPerson:"প্রতি জনের বাজেট",buildItinerary:"আমার ভ্রমণ পরিকল্পনা তৈরি করুন",formNote:"আপনার পরিকল্পনা এই ব্রাউজারে সংরক্ষিত হবে। ডাউনলোড করে ভাগ করতে পারেন।",itinerary:"আপনার ভ্রমণ পরিকল্পনা",addActivity:"＋ কাজ যোগ করুন",exportTrip:"↓ ভ্রমণ এক্সপোর্ট করুন",print:"প্রিন্ট",tripDuration:"ভ্রমণের সময়কাল",plannedActivities:"পরিকল্পিত কাজ",budgetPersonShort:"প্রতি জনের বাজেট",travelPace:"ভ্রমণের গতি",moveThings:"বদলে দেখুন",dayByDay:"দিন অনুযায়ী পরিকল্পনা",dragHint:"↕ টেনে ক্রম বদলান",activityLibraryEyebrow:"আরও ভাবনা",activityLibrary:"উপলভ্য কাজ",libraryFor:"এর জন্য ভাবনা দেখুন",libraryNote:". পরিকল্পনা থেকে সরালেও এটি এখানে থাকবে।",daysUnit:"দিন",travellersUnit:"ভ্রমণকারী",from:"থেকে",balancedStyle:"সবকিছুর একটু",relaxedStyle:"ধীর ও শান্ত",adventureStyle:"অ্যাডভেঞ্চার",cultureStyle:"সংস্কৃতি ও খাবার",familyStyle:"পরিবারের জন্য",budgetStyle:"কম বাজেট",searchActivities:"কাজ খুঁজুন",searchPlaceholder:"স্থান, খাবার, প্রকৃতি খুঁজুন…",addToWhichDay:"কোন দিনে যোগ করবেন",filterCategory:"বিভাগ",allCategories:"সব বিভাগ",attraction:"দর্শনীয় স্থান",food:"খাবার",nature:"প্রকৃতি",culture:"সংস্কৃতি",stay:"থাকা",transport:"যাতায়াত",freeTime:"অবসর সময়",maybeLater:"পরে দেখুন",ideasToFit:"পরে যোগ করার ভাবনা",ideasNote:"যে জায়গাগুলি এখনও ঠিক করেননি সেগুলি এখানে রাখুন।",keepItReal:"বাজেটের হিসাব",budgetSnapshot:"বাজেটের সারাংশ",currency:"মুদ্রা",groupBudget:"সবার মোট বাজেট",plannedSpend:"পরিকল্পিত কাজের খরচ",plannedPerPerson:"প্রতি জনের পরিকল্পিত খরচ",leftPerPerson:"প্রতি জনের বাকি",dailyAllowance:"দৈনিক বাকি",budgetNote:"কাজের খরচ প্রতি জনের আনুমানিক হিসাব। খরচ বদলালে এই সারাংশও বদলাবে।",seeBigPicture:"মানচিত্রে দেখুন",tripMap:"ভ্রমণের মানচিত্র",plannedStop:"পরিকল্পিত স্থান",savedIdea:"সংরক্ষিত ভাবনা",needInspiration:"নতুন ভাবনা চান?",inspirationNote:"বিশ্রাম, স্থানীয় খাবার এবং হঠাৎ পাওয়া অভিজ্ঞতার জন্য সময় রাখুন।",suggestTweak:"একটি পরামর্শ দিন ↗",humanTouchEyebrow:"ব্যক্তিগত সহায়তা",humanTouch:"ব্যক্তিগত সাহায্য চান?",humanTouchNote:"আপনার খসড়াকে সুন্দর ভ্রমণে পরিণত করতে Travlzi সাহায্য করতে পারে।",makeItYours:"নিজের মতো করে নিন",activityName:"কাজ বা স্থানের নাম",shortNote:"ছোট নোট",day:"দিন",time:"সময়",category:"বিভাগ",estimatedCost:"প্রতি জনের আনুমানিক খরচ",locationOptional:"স্থান (মানচিত্রের জন্য ঐচ্ছিক)",keepAsIdea:"ভাবনা হিসেবে রাখুন",addToItinerary:"পরিকল্পনায় যোগ করুন",stop:"স্থান",stops:"স্থানগুলি",places:"স্থানগুলি",added:"যোগ হয়েছে",addToDay:"দিনে যোগ করুন",noActivities:"এই ফিল্টারে কোনো কাজ নেই।",activitySpend:"কাজের খরচ",foodSpend:"খাবার",transportSpend:"যাতায়াত",staySpend:"থাকা",experienceSpend:"অভিজ্ঞতা",edit:"সম্পাদনা",remove:"সরান"}
  };
  const foreignDictionaries = {
    es: {home:"Inicio",essentials:"Imprescindibles de viaje",language:"Idioma",talkToTravlzi:"Habla con Travlzi ↗",plannerEyebrow:"TU VIAJE, A TU MANERA",introTitle:"Haz espacio para",introEm:"los buenos momentos.",introSub:"Crea un itinerario flexible, cambia tus planes y sigue tu viaje en el mapa.",setupEyebrow:"PRIMERO, LO ESENCIAL",tripDetails:"Detalles del viaje",destination:"¿Adónde vas?",startingFrom:"Punto de partida",startDate:"Fecha de inicio",endDate:"Fecha de fin",travellers:"Viajeros",travelStyle:"Estilo de viaje",budgetPerson:"Presupuesto por persona",buildItinerary:"Crear mi itinerario",formNote:"Tu plan se guarda en este navegador. No necesitas una cuenta. Expórtalo para compartirlo.",itinerary:"TU ITINERARIO",addActivity:"＋ Añadir actividad",exportTrip:"↓ Exportar viaje",print:"Imprimir",tripDuration:"Duración del viaje",plannedActivities:"Actividades planificadas",budgetPersonShort:"Presupuesto por persona",travelPace:"Ritmo del viaje",moveThings:"CAMBIA EL ORDEN",dayByDay:"Tu plan día a día",dragHint:"↕ Arrastra las tarjetas para reordenar",activityLibraryEyebrow:"NO TE PIERDAS NINGUNA IDEA",activityLibrary:"Actividades disponibles",libraryFor:"Ideas para",libraryNote:". Quitar una actividad del plan no la elimina de esta lista.",daysUnit:"días",travellersUnit:"viajeros",from:"desde",balancedStyle:"Un poco de todo",relaxedStyle:"Tranquilo y relajado",adventureStyle:"Aventura",cultureStyle:"Cultura y gastronomía",familyStyle:"Ideal para familias",budgetStyle:"Económico",searchActivities:"Buscar actividades",searchPlaceholder:"Buscar lugares, comida, naturaleza…",addToWhichDay:"Añadir al día",filterCategory:"Categoría",allCategories:"Todas las categorías",attraction:"Atracciones",food:"Comida",nature:"Naturaleza",culture:"Cultura",stay:"Alojamiento",transport:"Transporte",freeTime:"Tiempo libre",maybeLater:"PARA MÁS TARDE",ideasToFit:"Ideas para incluir",ideasNote:"Guarda aquí los lugares interesantes hasta decidir dónde encajan.",keepItReal:"CONTROLA EL GASTO",budgetSnapshot:"Resumen del presupuesto",currency:"Moneda",groupBudget:"Presupuesto total del grupo",plannedSpend:"Gasto estimado en actividades",plannedPerPerson:"Estimado por persona",leftPerPerson:"Restante por persona",dailyAllowance:"Presupuesto diario",budgetNote:"Los costes de las actividades son estimaciones por persona. Actualízalos para recalcular el resumen.",seeBigPicture:"VISTA GENERAL",tripMap:"Mapa del viaje",plannedStop:"Parada planificada",savedIdea:"Idea guardada",needInspiration:"¿Buscas inspiración?",inspirationNote:"Reserva tiempo para descansar, probar comida local y descubrir algo inesperado.",suggestTweak:"Sugerir un cambio ↗",humanTouchEyebrow:"UN POCO DE AYUDA SIEMPRE VIENE BIEN",humanTouch:"¿Quieres ayuda personal?",humanTouchNote:"Travlzi puede convertir tu borrador en un viaje lleno de detalles.",makeItYours:"HAZLO A TU MEDIDA",activityName:"Nombre de la actividad o lugar",shortNote:"Nota breve",day:"Día",time:"Hora",category:"Categoría",estimatedCost:"Coste estimado por persona",locationOptional:"Ubicación (opcional, para el mapa)",keepAsIdea:"Guardar como idea",addToItinerary:"Añadir al itinerario",stop:"parada",stops:"paradas",places:"lugares",added:"Añadido",addToDay:"Añadir al día",noActivities:"No hay actividades que coincidan con estos filtros.",activitySpend:"Gasto en actividades",foodSpend:"Comida",transportSpend:"Transporte",staySpend:"Alojamiento",experienceSpend:"Experiencias",edit:"Editar",remove:"Quitar",actualExpensesEyebrow:"GASTOS REALES",actualExpensesTitle:"Registra tus gastos",actualExpensesNote:"Anota lo que paga realmente el grupo. Estos importes se separan de las estimaciones del itinerario.",expenseDescription:"¿En qué gastaste?",expenseDescriptionPlaceholder:"p. ej., Taxi al aeropuerto",expenseCategory:"Categoría",expenseAmount:"Importe total del grupo",expenseDate:"Fecha",addExpense:"＋ Añadir gasto",actualSpendGroup:"Gasto real (grupo)",actualSpendPerPerson:"Gasto real por persona",actualBudgetLeft:"Presupuesto restante (grupo)",noExpenses:"Todavía no hay gastos registrados.",removeExpense:"Eliminar gasto",expensesCurrencyNote:"Introduce el importe total pagado por el grupo en la moneda seleccionada."},
    fr: {home:"Accueil",essentials:"Essentiels de voyage",language:"Langue",talkToTravlzi:"Contacter Travlzi ↗",plannerEyebrow:"VOTRE VOYAGE, À VOTRE FAÇON",introTitle:"Gardez de la place pour",introEm:"les beaux moments.",introSub:"Créez un itinéraire flexible, modifiez vos activités et visualisez votre voyage sur la carte.",setupEyebrow:"COMMENÇONS PAR L'ESSENTIEL",tripDetails:"Détails du voyage",destination:"Où partez-vous ?",startingFrom:"Départ de",startDate:"Date de départ",endDate:"Date de retour",travellers:"Voyageurs",travelStyle:"Style de voyage",budgetPerson:"Budget par personne",buildItinerary:"Créer mon itinéraire",formNote:"Votre plan est enregistré dans ce navigateur. Aucun compte nécessaire. Exportez-le pour le partager.",itinerary:"VOTRE ITINÉRAIRE",addActivity:"＋ Ajouter une activité",exportTrip:"↓ Exporter le voyage",print:"Imprimer",tripDuration:"Durée du voyage",plannedActivities:"Activités prévues",budgetPersonShort:"Budget par personne",travelPace:"Rythme du voyage",moveThings:"MODIFIEZ LE PROGRAMME",dayByDay:"Votre programme jour par jour",dragHint:"↕ Faites glisser les cartes pour les réorganiser",activityLibraryEyebrow:"NE MANQUEZ AUCUNE IDÉE",activityLibrary:"Activités disponibles",libraryFor:"Idées pour",libraryNote:". Retirer une activité du programme ne la supprime pas de cette liste.",daysUnit:"jours",travellersUnit:"voyageurs",from:"de",balancedStyle:"Un peu de tout",relaxedStyle:"Détente",adventureStyle:"Aventure",cultureStyle:"Culture et gastronomie",familyStyle:"En famille",budgetStyle:"Petit budget",searchActivities:"Rechercher des activités",searchPlaceholder:"Lieux, cuisine, nature…",addToWhichDay:"Ajouter au jour",filterCategory:"Catégorie",allCategories:"Toutes les catégories",attraction:"Sites à visiter",food:"Cuisine",nature:"Nature",culture:"Culture",stay:"Hébergement",transport:"Transport",freeTime:"Temps libre",maybeLater:"POUR PLUS TARD",ideasToFit:"Idées à intégrer",ideasNote:"Gardez ici les lieux intéressants jusqu'à ce que vous décidiez où les placer.",keepItReal:"GARDEZ LE CONTRÔLE",budgetSnapshot:"Aperçu du budget",currency:"Devise",groupBudget:"Budget total du groupe",plannedSpend:"Dépenses estimées des activités",plannedPerPerson:"Prévu par personne",leftPerPerson:"Reste par personne",dailyAllowance:"Budget quotidien",budgetNote:"Les coûts des activités sont estimés par personne. Modifiez-les pour mettre à jour cet aperçu.",seeBigPicture:"VUE D'ENSEMBLE",tripMap:"Carte du voyage",plannedStop:"Étape prévue",savedIdea:"Idée enregistrée",needInspiration:"Besoin d'inspiration ?",inspirationNote:"Gardez du temps pour souffler, goûter la cuisine locale et les découvertes imprévues.",suggestTweak:"Suggérer un ajustement ↗",humanTouchEyebrow:"UN PEU D'AIDE FAIT LA DIFFÉRENCE",humanTouch:"Envie d'un accompagnement ?",humanTouchNote:"Travlzi peut transformer votre brouillon en voyage riche en détails.",makeItYours:"PERSONNALISEZ",activityName:"Nom de l'activité ou du lieu",shortNote:"Note courte",day:"Jour",time:"Heure",category:"Catégorie",estimatedCost:"Coût estimé par personne",locationOptional:"Lieu (facultatif, pour la carte)",keepAsIdea:"Garder comme idée",addToItinerary:"Ajouter à l'itinéraire",stop:"étape",stops:"étapes",places:"lieux",added:"Ajouté",addToDay:"Ajouter au jour",noActivities:"Aucune activité ne correspond à ces filtres.",activitySpend:"Dépenses d'activités",foodSpend:"Repas",transportSpend:"Transport",staySpend:"Hébergement",experienceSpend:"Expériences",edit:"Modifier",remove:"Retirer",actualExpensesEyebrow:"DÉPENSES RÉELLES",actualExpensesTitle:"Suivez vos dépenses",actualExpensesNote:"Notez ce que votre groupe paie réellement. Ces montants sont distincts des estimations de l'itinéraire.",expenseDescription:"Quel était cet achat ?",expenseDescriptionPlaceholder:"ex. Taxi de l'aéroport",expenseCategory:"Catégorie",expenseAmount:"Montant total du groupe",expenseDate:"Date",addExpense:"＋ Ajouter une dépense",actualSpendGroup:"Dépenses réelles (groupe)",actualSpendPerPerson:"Réel par personne",actualBudgetLeft:"Budget restant (groupe)",noExpenses:"Aucune dépense enregistrée pour le moment.",removeExpense:"Supprimer la dépense",expensesCurrencyNote:"Saisissez le montant total payé par le groupe dans la devise sélectionnée."},
    de: {home:"Startseite",essentials:"Reise-Essentials",language:"Sprache",talkToTravlzi:"Travlzi kontaktieren ↗",plannerEyebrow:"DEINE REISE, DEIN WEG",introTitle:"Schaffe Platz für",introEm:"die schönen Momente.",introSub:"Plane flexibel, verschiebe Aktivitäten und sieh deine Reise auf der Karte.",setupEyebrow:"ZUERST DER ÜBERBLICK",tripDetails:"Reisedetails",destination:"Wohin geht die Reise?",startingFrom:"Startort",startDate:"Startdatum",endDate:"Enddatum",travellers:"Reisende",travelStyle:"Reisestil",budgetPerson:"Budget pro Person",buildItinerary:"Reiseplan erstellen",formNote:"Dein Plan wird in diesem Browser gespeichert. Kein Konto nötig. Exportiere ihn zum Teilen.",itinerary:"DEIN REISEPLAN",addActivity:"＋ Aktivität hinzufügen",exportTrip:"↓ Reise exportieren",print:"Drucken",tripDuration:"Reisedauer",plannedActivities:"Geplante Aktivitäten",budgetPersonShort:"Budget pro Person",travelPace:"Reisetempo",moveThings:"ORDNE DEINEN PLAN",dayByDay:"Dein Tagesplan",dragHint:"↕ Karten ziehen, um sie neu anzuordnen",activityLibraryEyebrow:"KEINE IDEE VERPASSEN",activityLibrary:"Verfügbare Aktivitäten",libraryFor:"Ideen für",libraryNote:". Entfernte Aktivitäten bleiben in dieser Liste verfügbar.",daysUnit:"Tage",travellersUnit:"Reisende",from:"ab",balancedStyle:"Von allem etwas",relaxedStyle:"Ruhig und entspannt",adventureStyle:"Abenteuer",cultureStyle:"Kultur und Essen",familyStyle:"Familienfreundlich",budgetStyle:"Preisbewusst",searchActivities:"Aktivitäten suchen",searchPlaceholder:"Orte, Essen, Natur suchen…",addToWhichDay:"Zu welchem Tag?",filterCategory:"Kategorie",allCategories:"Alle Kategorien",attraction:"Sehenswürdigkeiten",food:"Essen",nature:"Natur",culture:"Kultur",stay:"Unterkunft",transport:"Transport",freeTime:"Freizeit",maybeLater:"FÜR SPÄTER",ideasToFit:"Ideen für den Reiseplan",ideasNote:"Speichere interessante Orte hier, bis du sie einem Tag zuordnest.",keepItReal:"BUDGET IM BLICK",budgetSnapshot:"Budgetübersicht",currency:"Währung",groupBudget:"Gesamtbudget der Gruppe",plannedSpend:"Geplante Aktivitätskosten",plannedPerPerson:"Geplant pro Person",leftPerPerson:"Übrig pro Person",dailyAllowance:"Tagesbudget",budgetNote:"Aktivitätskosten sind Schätzungen pro Person. Bearbeite sie, um diese Übersicht zu aktualisieren.",seeBigPicture:"DER GROSSE ÜBERBLICK",tripMap:"Reisekarte",plannedStop:"Geplanter Halt",savedIdea:"Gespeicherte Idee",needInspiration:"Noch etwas Inspiration?",inspirationNote:"Plane Pausen ein, probiere lokale Küche und lass Platz für spontane Entdeckungen.",suggestTweak:"Änderung vorschlagen ↗",humanTouchEyebrow:"EIN WENIG HILFE MACHT VIEL AUS",humanTouch:"Persönliche Hilfe gewünscht?",humanTouchNote:"Travlzi hilft dir, aus deinem Entwurf eine Reise mit besonderen Details zu machen.",makeItYours:"MACH ES ZU DEINER REISE",activityName:"Name der Aktivität oder des Ortes",shortNote:"Kurze Notiz",day:"Tag",time:"Uhrzeit",category:"Kategorie",estimatedCost:"Geschätzte Kosten pro Person",locationOptional:"Ort (optional, für die Karte)",keepAsIdea:"Als Idee speichern",addToItinerary:"Zum Reiseplan hinzufügen",stop:"Stopp",stops:"Stopps",places:"Orte",added:"Hinzugefügt",addToDay:"Zum Tag hinzufügen",noActivities:"Keine Aktivitäten für diese Filter gefunden.",activitySpend:"Aktivitätskosten",foodSpend:"Essen",transportSpend:"Transport",staySpend:"Unterkunft",experienceSpend:"Erlebnisse",edit:"Bearbeiten",remove:"Entfernen",actualExpensesEyebrow:"TATSÄCHLICHE AUSGABEN",actualExpensesTitle:"Echte Ausgaben erfassen",actualExpensesNote:"Erfasse, was die Gruppe tatsächlich bezahlt. Diese Beträge werden getrennt von den Reiseplan-Schätzungen geführt.",expenseDescription:"Wofür hast du bezahlt?",expenseDescriptionPlaceholder:"z. B. Flughafentaxi",expenseCategory:"Kategorie",expenseAmount:"Gesamtbetrag der Gruppe",expenseDate:"Datum",addExpense:"＋ Ausgabe hinzufügen",actualSpendGroup:"Tatsächliche Ausgaben (Gruppe)",actualSpendPerPerson:"Tatsächlich pro Person",actualBudgetLeft:"Verbleibendes Gruppenbudget",noExpenses:"Noch keine Ausgaben erfasst.",removeExpense:"Ausgabe entfernen",expensesCurrencyNote:"Gib den Gesamtbetrag für die Gruppe in der ausgewählten Währung ein."},
    it: {home:"Home",essentials:"Accessori da viaggio",language:"Lingua",talkToTravlzi:"Contatta Travlzi ↗",plannerEyebrow:"IL TUO VIAGGIO, A MODO TUO",introTitle:"Lascia spazio a",introEm:"bei momenti.",introSub:"Crea un itinerario flessibile, sposta le attività e guarda il viaggio sulla mappa.",setupEyebrow:"PRIMA, IL QUADRO GENERALE",tripDetails:"Dettagli del viaggio",destination:"Dove vuoi andare?",startingFrom:"Partenza da",startDate:"Data di inizio",endDate:"Data di fine",travellers:"Viaggiatori",travelStyle:"Stile di viaggio",budgetPerson:"Budget per persona",buildItinerary:"Crea il mio itinerario",formNote:"Il piano viene salvato in questo browser. Non serve un account. Esportalo per condividerlo.",itinerary:"IL TUO ITINERARIO",addActivity:"＋ Aggiungi attività",exportTrip:"↓ Esporta viaggio",print:"Stampa",tripDuration:"Durata del viaggio",plannedActivities:"Attività pianificate",budgetPersonShort:"Budget per persona",travelPace:"Ritmo del viaggio",moveThings:"SPOSTA LE ATTIVITÀ",dayByDay:"Il tuo programma giorno per giorno",dragHint:"↕ Trascina le schede per riordinarle",activityLibraryEyebrow:"NON PERDERE NESSUNA IDEA",activityLibrary:"Attività disponibili",libraryFor:"Idee per",libraryNote:". Rimuovere un'attività dal piano non la elimina da questo elenco.",daysUnit:"giorni",travellersUnit:"viaggiatori",from:"da",balancedStyle:"Un po' di tutto",relaxedStyle:"Lento e rilassato",adventureStyle:"Avventura",cultureStyle:"Cultura e cucina",familyStyle:"Adatto alle famiglie",budgetStyle:"Attento al budget",searchActivities:"Cerca attività",searchPlaceholder:"Cerca luoghi, cibo, natura…",addToWhichDay:"Aggiungi al giorno",filterCategory:"Categoria",allCategories:"Tutte le categorie",attraction:"Attrazioni",food:"Cibo",nature:"Natura",culture:"Cultura",stay:"Alloggio",transport:"Trasporti",freeTime:"Tempo libero",maybeLater:"PER DOPO",ideasToFit:"Idee da inserire",ideasNote:"Conserva qui i luoghi interessanti finché non decidi dove inserirli.",keepItReal:"TIENI D'OCCHIO LE SPESE",budgetSnapshot:"Riepilogo del budget",currency:"Valuta",groupBudget:"Budget totale del gruppo",plannedSpend:"Spesa stimata per le attività",plannedPerPerson:"Previsto a persona",leftPerPerson:"Rimanente a persona",dailyAllowance:"Budget giornaliero",budgetNote:"I costi delle attività sono stime per persona. Modificali per aggiornare il riepilogo.",seeBigPicture:"PANORAMICA",tripMap:"Mappa del viaggio",plannedStop:"Tappa pianificata",savedIdea:"Idea salvata",needInspiration:"Serve un po' d'ispirazione?",inspirationNote:"Lascia spazio al riposo, alla cucina locale e alle scoperte inattese.",suggestTweak:"Suggerisci una modifica ↗",humanTouchEyebrow:"UN PICCOLO AIUTO FA LA DIFFERENZA",humanTouch:"Vuoi un aiuto personalizzato?",humanTouchNote:"Travlzi può trasformare la tua bozza in un viaggio ricco di dettagli.",makeItYours:"PERSONALIZZA",activityName:"Nome dell'attività o del luogo",shortNote:"Nota breve",day:"Giorno",time:"Ora",category:"Categoria",estimatedCost:"Costo stimato per persona",locationOptional:"Posizione (facoltativa, per la mappa)",keepAsIdea:"Salva come idea",addToItinerary:"Aggiungi all'itinerario",stop:"tappa",stops:"tappe",places:"luoghi",added:"Aggiunto",addToDay:"Aggiungi al giorno",noActivities:"Nessuna attività corrisponde ai filtri.",activitySpend:"Spesa per attività",foodSpend:"Cibo",transportSpend:"Trasporti",staySpend:"Alloggio",experienceSpend:"Esperienze",edit:"Modifica",remove:"Rimuovi",actualExpensesEyebrow:"SPESE REALI",actualExpensesTitle:"Registra le spese effettive",actualExpensesNote:"Annota quanto paga davvero il gruppo. Questi importi restano separati dalle stime dell'itinerario.",expenseDescription:"Per cosa hai pagato?",expenseDescriptionPlaceholder:"es. Taxi per l'aeroporto",expenseCategory:"Categoria",expenseAmount:"Importo totale del gruppo",expenseDate:"Data",addExpense:"＋ Aggiungi spesa",actualSpendGroup:"Spesa effettiva (gruppo)",actualSpendPerPerson:"Effettiva per persona",actualBudgetLeft:"Budget residuo del gruppo",noExpenses:"Nessuna spesa registrata.",removeExpense:"Elimina spesa",expensesCurrencyNote:"Inserisci l'importo totale pagato dal gruppo nella valuta selezionata."},
    ja: {home:"ホーム",essentials:"旅行の必需品",language:"言語",talkToTravlzi:"Travlziに相談 ↗",plannerEyebrow:"自分らしい旅を",introTitle:"心に残る時間を",introEm:"たっぷり楽しもう。",introSub:"自由に旅程を作成し、予定を入れ替えながら地図で旅を確認できます。",setupEyebrow:"まずは旅の概要から",tripDetails:"旅行の詳細",destination:"旅行先は？",startingFrom:"出発地",startDate:"開始日",endDate:"終了日",travellers:"旅行人数",travelStyle:"旅行スタイル",budgetPerson:"1人あたりの予算",buildItinerary:"旅程を作成",formNote:"旅程はこのブラウザーに保存されます。アカウントは不要です。エクスポートして共有できます。",itinerary:"旅行プラン",addActivity:"＋ アクティビティを追加",exportTrip:"↓ 旅行プランをエクスポート",print:"印刷",tripDuration:"旅行期間",plannedActivities:"予定アクティビティ",budgetPersonShort:"1人あたりの予算",travelPace:"旅行ペース",moveThings:"予定を自由に変更",dayByDay:"日ごとのプラン",dragHint:"↕ カードをドラッグして並べ替え",activityLibraryEyebrow:"アイデアを見つけよう",activityLibrary:"追加できるアクティビティ",libraryFor:"おすすめ：",libraryNote:"。プランから削除しても、この一覧には残ります。",daysUnit:"日",travellersUnit:"人",from:"出発地",balancedStyle:"バランスよく",relaxedStyle:"ゆったり",adventureStyle:"冒険",cultureStyle:"文化と食",familyStyle:"家族向け",budgetStyle:"節約重視",searchActivities:"アクティビティを検索",searchPlaceholder:"場所、食事、自然を検索…",addToWhichDay:"追加する日",filterCategory:"カテゴリー",allCategories:"すべて",attraction:"観光スポット",food:"食事",nature:"自然",culture:"文化",stay:"宿泊",transport:"交通",freeTime:"自由時間",maybeLater:"あとで追加",ideasToFit:"追加候補",ideasNote:"行き先を決めるまで、気になる場所をここに保存できます。",keepItReal:"予算を確認",budgetSnapshot:"予算サマリー",currency:"通貨",groupBudget:"グループ全体の予算",plannedSpend:"予定アクティビティ費用",plannedPerPerson:"1人あたりの予定額",leftPerPerson:"1人あたりの残額",dailyAllowance:"1日あたりの予算",budgetNote:"アクティビティ費用は1人あたりの概算です。費用を編集するとサマリーも更新されます。",seeBigPicture:"全体を見る",tripMap:"旅行マップ",plannedStop:"予定スポット",savedIdea:"保存したアイデア",needInspiration:"アイデアが必要ですか？",inspirationNote:"休憩や地元の食事、思いがけない発見のための時間も確保しましょう。",suggestTweak:"調整案を提案 ↗",humanTouchEyebrow:"ちょっとしたサポート",humanTouch:"旅の相談をしませんか？",humanTouchNote:"Travlziが旅程をより充実した旅行に仕上げるお手伝いをします。",makeItYours:"自分好みに編集",activityName:"アクティビティ・場所の名前",shortNote:"メモ",day:"日",time:"時間",category:"カテゴリー",estimatedCost:"1人あたりの予算目安",locationOptional:"場所（地図用・任意）",keepAsIdea:"アイデアとして保存",addToItinerary:"旅程に追加",stop:"か所",stops:"か所",places:"件",added:"追加済み",addToDay:"日に追加",noActivities:"条件に一致するアクティビティはありません。",activitySpend:"アクティビティ費用",foodSpend:"食事",transportSpend:"交通",staySpend:"宿泊",experienceSpend:"体験",edit:"編集",remove:"削除",actualExpensesEyebrow:"実際の支出",actualExpensesTitle:"実際に使った金額を記録",actualExpensesNote:"グループが実際に支払った金額を記録します。旅程の見積もりとは別に管理されます。",expenseDescription:"何に支払いましたか？",expenseDescriptionPlaceholder:"例：空港タクシー",expenseCategory:"カテゴリー",expenseAmount:"グループ全体の支払額",expenseDate:"日付",addExpense:"＋ 支出を追加",actualSpendGroup:"実際の支出（グループ）",actualSpendPerPerson:"1人あたりの実支出",actualBudgetLeft:"グループ予算の残額",noExpenses:"支出はまだ登録されていません。",removeExpense:"支出を削除",expensesCurrencyNote:"選択中の通貨で、グループ全体の支払額を入力してください。"}
  };
  for (const [code, pack] of Object.entries(foreignDictionaries)) dictionaries[code] = {...dictionaries.en, ...pack};
  const expenseTranslations = {
    hi:{actualExpensesEyebrow:"वास्तविक खर्च",actualExpensesTitle:"वास्तविक खर्च दर्ज करें",actualExpensesNote:"समूह ने वास्तव में कितना भुगतान किया, उसे दर्ज करें। यह अनुमानित खर्च से अलग रहेगा।",expenseDescription:"किस चीज़ के लिए भुगतान किया?",expenseDescriptionPlaceholder:"जैसे एयरपोर्ट टैक्सी",expenseCategory:"श्रेणी",expenseAmount:"पूरे समूह का भुगतान",expenseDate:"तारीख",addExpense:"＋ खर्च जोड़ें",actualSpendGroup:"वास्तविक खर्च (समूह)",actualSpendPerPerson:"प्रति व्यक्ति वास्तविक खर्च",actualBudgetLeft:"समूह का शेष बजट",noExpenses:"अभी कोई खर्च दर्ज नहीं है।",removeExpense:"खर्च हटाएँ",expensesCurrencyNote:"चुनी हुई मुद्रा में समूह द्वारा चुकाई गई कुल राशि दर्ज करें।"},
    kn:{actualExpensesEyebrow:"ನಿಜವಾದ ಖರ್ಚು",actualExpensesTitle:"ನಿಜವಾದ ವೆಚ್ಚ ದಾಖಲಿಸಿ",actualExpensesNote:"ಗುಂಪು ನಿಜವಾಗಿ ಪಾವತಿಸಿದ ಮೊತ್ತವನ್ನು ದಾಖಲಿಸಿ. ಇದು ಅಂದಾಜು ವೆಚ್ಚದಿಂದ ಪ್ರತ್ಯೇಕವಾಗಿರುತ್ತದೆ.",expenseDescription:"ಯಾವುದಕ್ಕಾಗಿ ಪಾವತಿಸಿದ್ದೀರಿ?",expenseDescriptionPlaceholder:"ಉದಾ. ವಿಮಾನ ನಿಲ್ದಾಣದ ಟ್ಯಾಕ್ಸಿ",expenseCategory:"ವರ್ಗ",expenseAmount:"ಗುಂಪಿನ ಒಟ್ಟು ಪಾವತಿ",expenseDate:"ದಿನಾಂಕ",addExpense:"＋ ವೆಚ್ಚ ಸೇರಿಸಿ",actualSpendGroup:"ನಿಜವಾದ ವೆಚ್ಚ (ಗುಂಪು)",actualSpendPerPerson:"ಪ್ರತಿ ವ್ಯಕ್ತಿಯ ನಿಜವಾದ ವೆಚ್ಚ",actualBudgetLeft:"ಗುಂಪಿನ ಉಳಿದ ಬಜೆಟ್",noExpenses:"ಇನ್ನೂ ವೆಚ್ಚಗಳನ್ನು ದಾಖಲಿಸಿಲ್ಲ.",removeExpense:"ವೆಚ್ಚ ತೆಗೆದುಹಾಕಿ",expensesCurrencyNote:"ಆಯ್ಕೆ ಮಾಡಿದ ಕರೆನ್ಸಿಯಲ್ಲಿ ಗುಂಪು ಪಾವತಿಸಿದ ಒಟ್ಟು ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ."},
    ta:{actualExpensesEyebrow:"உண்மையான செலவுகள்",actualExpensesTitle:"உண்மையான செலவுகளைப் பதிவு செய்யுங்கள்",actualExpensesNote:"குழு உண்மையில் செலுத்திய தொகையைப் பதிவு செய்யுங்கள். இது திட்ட மதிப்பீட்டிலிருந்து தனியாக இருக்கும்.",expenseDescription:"எதற்காகச் செலுத்தினீர்கள்?",expenseDescriptionPlaceholder:"எ.கா. விமான நிலைய டாக்ஸி",expenseCategory:"வகை",expenseAmount:"குழுவின் மொத்தத் தொகை",expenseDate:"தேதி",addExpense:"＋ செலவைச் சேர்",actualSpendGroup:"உண்மையான செலவு (குழு)",actualSpendPerPerson:"ஒருவருக்கான உண்மையான செலவு",actualBudgetLeft:"குழுவின் மீதமுள்ள பட்ஜெட்",noExpenses:"இன்னும் செலவுகள் பதிவு செய்யப்படவில்லை.",removeExpense:"செலவை நீக்கு",expensesCurrencyNote:"தேர்ந்தெடுத்த நாணயத்தில் குழு செலுத்திய மொத்தத் தொகையை உள்ளிடுங்கள்."},
    te:{actualExpensesEyebrow:"నిజమైన ఖర్చులు",actualExpensesTitle:"నిజమైన ఖర్చులను నమోదు చేయండి",actualExpensesNote:"గ్రూప్ నిజంగా చెల్లించిన మొత్తాన్ని నమోదు చేయండి. ఇది అంచనా ఖర్చుల నుంచి వేరుగా ఉంటుంది.",expenseDescription:"దేనికి చెల్లించారు?",expenseDescriptionPlaceholder:"ఉదా. విమానాశ్రయ టాక్సీ",expenseCategory:"వర్గం",expenseAmount:"గ్రూప్ మొత్తం చెల్లింపు",expenseDate:"తేదీ",addExpense:"＋ ఖర్చు జోడించండి",actualSpendGroup:"నిజమైన ఖర్చు (గ్రూప్)",actualSpendPerPerson:"ఒక్కొక్కరి నిజమైన ఖర్చు",actualBudgetLeft:"గ్రూప్ మిగిలిన బడ్జెట్",noExpenses:"ఇంకా ఖర్చులు నమోదు కాలేదు.",removeExpense:"ఖర్చు తొలగించండి",expensesCurrencyNote:"ఎంచుకున్న కరెన్సీలో గ్రూప్ చెల్లించిన మొత్తం నమోదు చేయండి."},
    ml:{actualExpensesEyebrow:"യഥാർത്ഥ ചെലവുകൾ",actualExpensesTitle:"യഥാർത്ഥ ചെലവുകൾ രേഖപ്പെടുത്തുക",actualExpensesNote:"യാത്രാസംഘം യഥാർത്ഥത്തിൽ നൽകിയ തുക രേഖപ്പെടുത്തുക. ഇത് കണക്കാക്കിയ ചെലവിൽ നിന്ന് വേറെയാണ്.",expenseDescription:"എന്തിനാണ് പണം ചെലവാക്കിയത്?",expenseDescriptionPlaceholder:"ഉദാ. എയർപോർട്ട് ടാക്സി",expenseCategory:"വിഭാഗം",expenseAmount:"സംഘത്തിന്റെ ആകെ തുക",expenseDate:"തീയതി",addExpense:"＋ ചെലവ് ചേർക്കുക",actualSpendGroup:"യഥാർത്ഥ ചെലവ് (സംഘം)",actualSpendPerPerson:"ഒരാൾക്കുള്ള യഥാർത്ഥ ചെലവ്",actualBudgetLeft:"സംഘത്തിന്റെ ശേഷിക്കുന്ന ബജറ്റ്",noExpenses:"ചെലവുകൾ ഇതുവരെ രേഖപ്പെടുത്തിയിട്ടില്ല.",removeExpense:"ചെലവ് നീക്കുക",expensesCurrencyNote:"തിരഞ്ഞെടുത്ത കറൻസിയിൽ സംഘം നൽകിയ ആകെ തുക നൽകുക."},
    mr:{actualExpensesEyebrow:"प्रत्यक्ष खर्च",actualExpensesTitle:"प्रत्यक्ष खर्च नोंदवा",actualExpensesNote:"गटाने प्रत्यक्ष किती पैसे दिले ते नोंदवा. हा खर्च अंदाजित खर्चापेक्षा वेगळा असेल.",expenseDescription:"कशासाठी पैसे दिले?",expenseDescriptionPlaceholder:"उदा. विमानतळ टॅक्सी",expenseCategory:"प्रकार",expenseAmount:"संपूर्ण गटाने दिलेली रक्कम",expenseDate:"दिनांक",addExpense:"＋ खर्च जोडा",actualSpendGroup:"प्रत्यक्ष खर्च (गट)",actualSpendPerPerson:"प्रति व्यक्ती प्रत्यक्ष खर्च",actualBudgetLeft:"गटाचे उर्वरित बजेट",noExpenses:"अद्याप खर्च नोंदवलेला नाही.",removeExpense:"खर्च काढा",expensesCurrencyNote:"निवडलेल्या चलनात गटाने दिलेली एकूण रक्कम भरा."},
    bn:{actualExpensesEyebrow:"প্রকৃত খরচ",actualExpensesTitle:"প্রকৃত খরচ লিখে রাখুন",actualExpensesNote:"দল বাস্তবে কত খরচ করেছে তা লিখুন। এটি পরিকল্পনার আনুমানিক খরচ থেকে আলাদা থাকবে।",expenseDescription:"কীসের জন্য খরচ হয়েছে?",expenseDescriptionPlaceholder:"যেমন বিমানবন্দরের ট্যাক্সি",expenseCategory:"বিভাগ",expenseAmount:"পুরো দলের মোট খরচ",expenseDate:"তারিখ",addExpense:"＋ খরচ যোগ করুন",actualSpendGroup:"প্রকৃত খরচ (দল)",actualSpendPerPerson:"প্রতি ব্যক্তির প্রকৃত খরচ",actualBudgetLeft:"দলের অবশিষ্ট বাজেট",noExpenses:"এখনও কোনো খরচ লেখা হয়নি।",removeExpense:"খরচ মুছুন",expensesCurrencyNote:"নির্বাচিত মুদ্রায় দলের মোট দেওয়া অর্থ লিখুন।"}
  };
  for (const [code, pack] of Object.entries(expenseTranslations)) Object.assign(dictionaries[code], pack);

  const localeByLanguage = {en:"en-IN",hi:"hi-IN",kn:"kn-IN",ta:"ta-IN",te:"te-IN",ml:"ml-IN",mr:"mr-IN",bn:"bn-IN",es:"es-ES",fr:"fr-FR",de:"de-DE",it:"it-IT",ja:"ja-JP"};
  const t = key => (dictionaries[state.trip?.language||"en"]||dictionaries.en)[key] || dictionaries.en[key] || key;
  const money = value => {
    const requested=state.trip?.currency||"INR";
    const currency=state.currencyRates?.[requested]?requested:"INR";
    const rate=Number(state.currencyRates?.[currency]||1);
    return new Intl.NumberFormat(localeByLanguage[state.trip?.language||"en"]||"en-IN",{style:"currency",currency,maximumFractionDigits:0}).format((Number(value)||0)*rate);
  };
  const toINR = value => (Number(value)||0)/Number(state.currencyRates?.[state.trip?.currency||"INR"]||1);
  const fromINR = value => (Number(value)||0)*Number(state.currencyRates?.[state.trip?.currency||"INR"]||1);

  const uid = () => "a"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const destinations = {
    goa:{name:"Goa",lat:15.4909,lon:73.8278,places:[
      ["Breakfast by the beach","Ease into the day with a relaxed breakfast near the water.","Food","08:30",650,15.2993,73.9122],
      ["Fort Aguada","Explore the historic fort and its sweeping sea views.","Culture","10:30",50,15.4923,73.7737],
      ["Lunch in Panjim","Try a local Goan thali and regional flavours.","Food","13:00",900,15.4989,73.8278],
      ["Fontainhas heritage walk","Wander through colourful lanes and old Portuguese-era homes.","Culture","16:00",0,15.4982,73.8310],
      ["Sunset at Vagator","Finish the day with a coastal sunset.","Nature","17:45",0,15.5975,73.7355],
      ["Spice plantation visit","Discover tropical spices and a traditional lunch.","Nature","10:00",1200,15.4167,74.0550],
      ["Kayaking or watersports","Choose a water activity that suits the season and conditions.","Attraction","15:00",1500,15.5330,73.7660]
    ]},
    kerala:{name:"Kerala",lat:9.9312,lon:76.2673,places:[
      ["Fort Kochi walk","Explore the waterfront, heritage lanes and cafés.","Culture","08:30",0,9.9658,76.2421],
      ["Chinese fishing nets","See the iconic fishing nets along the harbour.","Attraction","10:00",0,9.9667,76.2425],
      ["Kerala lunch","Try a traditional Kerala sadya or local seafood.","Food","13:00",650,9.9312,76.2673],
      ["Mattancherry Palace","Discover Kerala's layered history and murals.","Culture","15:00",20,9.9570,76.2590],
      ["Sunset ferry","Take a scenic ferry ride across the harbour.","Nature","17:30",100,9.9670,76.2500],
      ["Backwater day trip","Slow down with a backwater cruise and village views.","Nature","09:00",1800,9.4981,76.3388]
    ]},
    bali:{name:"Bali",lat:-8.4095,lon:115.1889,places:[
      ["Ubud morning market","Browse crafts, fruit and local treats.","Culture","08:30",100, -8.5069,115.2625],
      ["Tegallalang rice terraces","Walk through Bali's iconic green terraces.","Nature","10:30",150,-8.4312,115.2792],
      ["Local Balinese lunch","Take a break for nasi campur and fresh juice.","Food","13:00",180, -8.5069,115.2625],
      ["Tirta Empul temple","Visit the historic water temple respectfully.","Culture","15:00",100,-8.4150,115.3150],
      ["Campuhan ridge walk","Enjoy a gentle late-afternoon nature walk.","Nature","17:00",0,-8.5005,115.2550],
      ["Beach sunset","Leave the evening open for the coast.","Nature","17:45",0,-8.7200,115.1680]
    ]},
    kyoto:{name:"Kyoto",lat:35.0116,lon:135.7681,places:[
      ["Nishiki Market","Sample local snacks and browse food stalls.","Food","09:00",0,35.0050,135.7648],
      ["Fushimi Inari","Walk beneath the famous torii gates.","Culture","10:30",0,34.9671,135.7727],
      ["Traditional lunch","Enjoy a seasonal Japanese set meal.","Food","13:00",1800,35.0037,135.7681],
      ["Kiyomizu-dera","Explore the hillside temple and city views.","Culture","15:00",500,34.9949,135.7850],
      ["Gion evening stroll","Discover the historic streets at a respectful pace.","Culture","17:30",0,35.0036,135.7785]
    ]},
    interlaken:{name:"Interlaken",lat:46.6863,lon:7.8632,places:[
      ["Höhematte park","Start with open views of the Jungfrau peaks.","Nature","09:00",0,46.6867,7.8632],
      ["Harder Kulm viewpoint","Ride up for a panoramic view over Interlaken.","Attraction","10:30",4000,46.7010,7.8510],
      ["Swiss lunch","Try a local café and a hearty Swiss meal.","Food","13:00",2500,46.6863,7.8632],
      ["Lake Brienz lakeside","Enjoy the turquoise lake and mountain scenery.","Nature","15:00",0,46.7540,7.9580],
      ["Old town evening","Browse the town centre and enjoy a relaxed dinner.","Food","18:00",2200,46.6863,7.8632]
    ]},
    inverness:{name:"Inverness",lat:57.4778,lon:-4.2247,places:[
      ["River Ness walk","Follow the riverside paths into the city.","Nature","09:00",0,57.4770,-4.2240],
      ["Inverness Castle viewpoint","Take in the views over the River Ness.","Culture","10:30",0,57.4760,-4.2240],
      ["Highland café lunch","Pause for local produce and a warm drink.","Food","13:00",1600,57.4778,-4.2247],
      ["Leakey's Bookshop","Explore the atmospheric second-hand bookshop.","Culture","15:00",0,57.4784,-4.2253],
      ["Caledonian Canal","Enjoy an easy walk beside the canal.","Nature","17:00",0,57.4710,-4.2490]
    ]},
    pondicherry:{name:"Pondicherry",lat:11.9416,lon:79.8083,places:[
      ["Promenade Beach sunrise","Enjoy an early walk along the seafront promenade.","Nature","06:00",0,11.9354,79.8426],
      ["White Town / French Quarter","Explore the heritage streets and colourful colonial-era facades on foot.","Culture","08:00",0,11.9340,79.8356],
      ["Sri Aurobindo Ashram","Visit the ashram quietly and follow the visitor guidance on site.","Culture","10:00",0,11.9322,79.8350],
      ["Bharathi Park and French War Memorial","Take a relaxed walk through the green heart of the heritage quarter.","Attraction","11:30",0,11.9311,79.8330],
      ["Pondicherry lunch","Try local Tamil flavours and the town's café culture.","Food","13:00",650,11.9330,79.8350],
      ["Serenity Beach","Spend the late afternoon by the coast; check sea conditions before swimming.","Nature","16:00",0,11.9688,79.8437],
      ["Auroville Visitor Centre","Explore the visitor centre and learn about the Auroville community.","Culture","09:00",0,12.0055,79.8099],
      ["Matrimandir viewing area","Visit the designated viewing area; check current access and booking guidance first.","Attraction","10:30",0,12.0059,79.8084],
      ["Chunnambar Boat House","Check local boat availability and conditions for a trip towards Paradise Beach.","Attraction","14:00",300,11.8769,79.8140],
      ["Paradise Beach","Enjoy the beach if boat services and weather conditions permit.","Nature","15:00",0,11.8794,79.8172],
      ["Botanical Garden","Take a slower walk among the garden paths and greenery.","Nature","17:00",30,11.9285,79.8258]
    ]},
    agatti:{name:"Agatti Island",lat:10.8510,lon:72.1850,places:[
      ["Lagoon morning","Enjoy the clear lagoon and a gentle beach walk.","Nature","08:00",0,10.8510,72.1850],
      ["Snorkelling session","Explore the reef only with an authorised local operator and suitable conditions.","Attraction","10:00",1800,10.8500,72.1860],
      ["Island lunch","Try a simple local meal and fresh coconut.","Food","13:00",700,10.8510,72.1850],
      ["Coastal village walk","Explore the island respectfully with local guidance.","Culture","16:00",0,10.8550,72.1900],
      ["Lagoon sunset","Keep the evening open for the water and changing light.","Nature","17:30",0,10.8510,72.1850]
    ]}
  };
  Object.assign(destinations, {
  "mysore": {
    "name": "Mysuru",
    "lat": 12.3051,
    "lon": 76.6551,
    "places": [
      [
        "Mysore Palace",
        "Explore Mysore Palace; check local visitor information before your visit.",
        "Culture",
        "09:00",
        150,
        12.3052,
        76.6552
      ],
      [
        "Chamundi Hill",
        "Explore Chamundi Hill; check local visitor information before your visit.",
        "Nature",
        "11:00",
        0,
        12.272,
        76.67
      ],
      [
        "Devaraja Market",
        "Explore Devaraja Market; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        12.316,
        76.655
      ]
    ]
  },
  "bengaluru": {
    "name": "Bengaluru",
    "lat": 12.9716,
    "lon": 77.5946,
    "places": [
      [
        "Lalbagh Botanical Garden",
        "Explore Lalbagh Botanical Garden; check local visitor information before your visit.",
        "Nature",
        "09:00",
        50,
        12.9507,
        77.5848
      ],
      [
        "Cubbon Park",
        "Explore Cubbon Park; check local visitor information before your visit.",
        "Nature",
        "11:00",
        0,
        12.9763,
        77.5929
      ],
      [
        "Bengaluru Palace",
        "Explore Bengaluru Palace; check local visitor information before your visit.",
        "Culture",
        "14:00",
        250,
        12.9987,
        77.592
      ]
    ]
  },
  "mumbai": {
    "name": "Mumbai",
    "lat": 19.076,
    "lon": 72.8777,
    "places": [
      [
        "Gateway of India",
        "Explore Gateway of India; check local visitor information before your visit.",
        "Attraction",
        "09:00",
        0,
        18.9219,
        72.8347
      ],
      [
        "CSMVS Museum",
        "Explore CSMVS Museum; check local visitor information before your visit.",
        "Culture",
        "11:00",
        500,
        18.9269,
        72.8326
      ],
      [
        "Marine Drive",
        "Explore Marine Drive; check local visitor information before your visit.",
        "Nature",
        "14:00",
        0,
        18.9432,
        72.8235
      ]
    ]
  },
  "delhi": {
    "name": "Delhi",
    "lat": 28.6139,
    "lon": 77.209,
    "places": [
      [
        "Red Fort",
        "Explore Red Fort; check local visitor information before your visit.",
        "Culture",
        "09:00",
        100,
        28.6562,
        77.241
      ],
      [
        "Qutub Minar",
        "Explore Qutub Minar; check local visitor information before your visit.",
        "Culture",
        "11:00",
        100,
        28.5245,
        77.1855
      ],
      [
        "Humayun Tomb",
        "Explore Humayun Tomb; check local visitor information before your visit.",
        "Culture",
        "14:00",
        100,
        28.5933,
        77.2507
      ]
    ]
  },
  "agra": {
    "name": "Agra",
    "lat": 27.1767,
    "lon": 78.0081,
    "places": [
      [
        "Taj Mahal",
        "Explore Taj Mahal; check local visitor information before your visit.",
        "Culture",
        "09:00",
        1100,
        27.1751,
        78.0421
      ],
      [
        "Agra Fort",
        "Explore Agra Fort; check local visitor information before your visit.",
        "Culture",
        "11:00",
        650,
        27.1795,
        78.0211
      ],
      [
        "Mehtab Bagh",
        "Explore Mehtab Bagh; check local visitor information before your visit.",
        "Nature",
        "14:00",
        30,
        27.1798,
        78.0417
      ]
    ]
  },
  "jaipur": {
    "name": "Jaipur",
    "lat": 26.9124,
    "lon": 75.7873,
    "places": [
      [
        "Amber Fort",
        "Explore Amber Fort; check local visitor information before your visit.",
        "Culture",
        "09:00",
        200,
        26.9855,
        75.8513
      ],
      [
        "Hawa Mahal",
        "Explore Hawa Mahal; check local visitor information before your visit.",
        "Culture",
        "11:00",
        200,
        26.9239,
        75.8267
      ],
      [
        "City Palace",
        "Explore City Palace; check local visitor information before your visit.",
        "Culture",
        "14:00",
        300,
        26.9258,
        75.8237
      ]
    ]
  },
  "udaipur": {
    "name": "Udaipur",
    "lat": 24.5854,
    "lon": 73.7125,
    "places": [
      [
        "City Palace",
        "Explore City Palace; check local visitor information before your visit.",
        "Culture",
        "09:00",
        400,
        24.5764,
        73.6835
      ],
      [
        "Lake Pichola",
        "Explore Lake Pichola; check local visitor information before your visit.",
        "Nature",
        "11:00",
        0,
        24.5726,
        73.6805
      ],
      [
        "Saheliyon ki Bari",
        "Explore Saheliyon ki Bari; check local visitor information before your visit.",
        "Nature",
        "14:00",
        30,
        24.6,
        73.685
      ]
    ]
  },
  "jodhpur": {
    "name": "Jodhpur",
    "lat": 26.2389,
    "lon": 73.0243,
    "places": [
      [
        "Mehrangarh Fort",
        "Explore Mehrangarh Fort; check local visitor information before your visit.",
        "Culture",
        "09:00",
        200,
        26.2978,
        73.0186
      ],
      [
        "Jaswant Thada",
        "Explore Jaswant Thada; check local visitor information before your visit.",
        "Culture",
        "11:00",
        30,
        26.303,
        73.0194
      ],
      [
        "Clock Tower Market",
        "Explore Clock Tower Market; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        26.296,
        73.024
      ]
    ]
  },
  "jaisalmer": {
    "name": "Jaisalmer",
    "lat": 26.9157,
    "lon": 70.9083,
    "places": [
      [
        "Jaisalmer Fort",
        "Explore Jaisalmer Fort; check local visitor information before your visit.",
        "Culture",
        "09:00",
        0,
        26.9124,
        70.912
      ],
      [
        "Patwon Ki Haveli",
        "Explore Patwon Ki Haveli; check local visitor information before your visit.",
        "Culture",
        "11:00",
        100,
        26.9158,
        70.914
      ],
      [
        "Gadisar Lake",
        "Explore Gadisar Lake; check local visitor information before your visit.",
        "Nature",
        "14:00",
        0,
        26.908,
        70.916
      ]
    ]
  },
  "varanasi": {
    "name": "Varanasi",
    "lat": 25.3176,
    "lon": 82.9739,
    "places": [
      [
        "Dashashwamedh Ghat",
        "Explore Dashashwamedh Ghat; check local visitor information before your visit.",
        "Culture",
        "09:00",
        0,
        25.3068,
        83.0107
      ],
      [
        "Kashi Vishwanath Temple",
        "Explore Kashi Vishwanath Temple; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        25.3109,
        83.0107
      ],
      [
        "Sarnath",
        "Explore Sarnath; check local visitor information before your visit.",
        "Culture",
        "14:00",
        20,
        25.381,
        83.021
      ]
    ]
  },
  "amritsar": {
    "name": "Amritsar",
    "lat": 31.634,
    "lon": 74.8723,
    "places": [
      [
        "Golden Temple",
        "Explore Golden Temple; check local visitor information before your visit.",
        "Culture",
        "09:00",
        0,
        31.62,
        74.8765
      ],
      [
        "Jallianwala Bagh",
        "Explore Jallianwala Bagh; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        31.6206,
        74.88
      ],
      [
        "Partition Museum",
        "Explore Partition Museum; check local visitor information before your visit.",
        "Culture",
        "14:00",
        10,
        31.624,
        74.878
      ]
    ]
  },
  "shimla": {
    "name": "Shimla",
    "lat": 31.1048,
    "lon": 77.1734,
    "places": [
      [
        "The Ridge",
        "Explore The Ridge; check local visitor information before your visit.",
        "Nature",
        "09:00",
        0,
        31.1048,
        77.1734
      ],
      [
        "Mall Road",
        "Explore Mall Road; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        31.103,
        77.171
      ],
      [
        "Jakhu Temple",
        "Explore Jakhu Temple; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        31.096,
        77.18
      ]
    ]
  },
  "manali": {
    "name": "Manali",
    "lat": 32.2432,
    "lon": 77.1892,
    "places": [
      [
        "Hadimba Temple",
        "Explore Hadimba Temple; check local visitor information before your visit.",
        "Culture",
        "09:00",
        0,
        32.248,
        77.177
      ],
      [
        "Old Manali",
        "Explore Old Manali; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        32.257,
        77.185
      ],
      [
        "Solang Valley",
        "Explore Solang Valley; check local visitor information before your visit.",
        "Nature",
        "14:00",
        0,
        32.316,
        77.161
      ]
    ]
  },
  "srinagar": {
    "name": "Srinagar",
    "lat": 34.0837,
    "lon": 74.7973,
    "places": [
      [
        "Dal Lake",
        "Explore Dal Lake; check local visitor information before your visit.",
        "Nature",
        "09:00",
        0,
        34.0837,
        74.8723
      ],
      [
        "Mughal Gardens",
        "Explore Mughal Gardens; check local visitor information before your visit.",
        "Nature",
        "11:00",
        30,
        34.09,
        74.883
      ],
      [
        "Shankaracharya Temple",
        "Explore Shankaracharya Temple; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        34.079,
        74.885
      ]
    ]
  },
  "leh": {
    "name": "Leh",
    "lat": 34.1526,
    "lon": 77.5771,
    "places": [
      [
        "Leh Palace",
        "Explore Leh Palace; check local visitor information before your visit.",
        "Culture",
        "09:00",
        100,
        34.165,
        77.584
      ],
      [
        "Shanti Stupa",
        "Explore Shanti Stupa; check local visitor information before your visit.",
        "Attraction",
        "11:00",
        0,
        34.164,
        77.573
      ],
      [
        "Hall of Fame",
        "Explore Hall of Fame; check local visitor information before your visit.",
        "Culture",
        "14:00",
        100,
        34.135,
        77.546
      ]
    ]
  },
  "rishikesh": {
    "name": "Rishikesh",
    "lat": 30.0869,
    "lon": 78.2676,
    "places": [
      [
        "Ram Jhula",
        "Explore Ram Jhula; check local visitor information before your visit.",
        "Attraction",
        "09:00",
        0,
        30.12,
        78.316
      ],
      [
        "Triveni Ghat",
        "Explore Triveni Ghat; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        30.103,
        78.293
      ],
      [
        "Beatles Ashram",
        "Explore Beatles Ashram; check local visitor information before your visit.",
        "Culture",
        "14:00",
        150,
        30.108,
        78.318
      ]
    ]
  },
  "kolkata": {
    "name": "Kolkata",
    "lat": 22.5726,
    "lon": 88.3639,
    "places": [
      [
        "Victoria Memorial",
        "Explore Victoria Memorial; check local visitor information before your visit.",
        "Culture",
        "09:00",
        30,
        22.5448,
        88.3426
      ],
      [
        "Howrah Bridge",
        "Explore Howrah Bridge; check local visitor information before your visit.",
        "Attraction",
        "11:00",
        0,
        22.5851,
        88.3468
      ],
      [
        "Indian Museum",
        "Explore Indian Museum; check local visitor information before your visit.",
        "Culture",
        "14:00",
        50,
        22.5576,
        88.351
      ]
    ]
  },
  "darjeeling": {
    "name": "Darjeeling",
    "lat": 27.041,
    "lon": 88.2663,
    "places": [
      [
        "Tiger Hill",
        "Explore Tiger Hill; check local visitor information before your visit.",
        "Nature",
        "09:00",
        0,
        27.012,
        88.263
      ],
      [
        "Batasia Loop",
        "Explore Batasia Loop; check local visitor information before your visit.",
        "Attraction",
        "11:00",
        30,
        27.041,
        88.243
      ],
      [
        "Himalayan Mountaineering Institute",
        "Explore Himalayan Mountaineering Institute; check local visitor information before your visit.",
        "Culture",
        "14:00",
        60,
        27.05,
        88.267
      ]
    ]
  },
  "gangtok": {
    "name": "Gangtok",
    "lat": 27.3389,
    "lon": 88.6065,
    "places": [
      [
        "MG Marg",
        "Explore MG Marg; check local visitor information before your visit.",
        "Culture",
        "09:00",
        0,
        27.3314,
        88.6138
      ],
      [
        "Rumtek Monastery",
        "Explore Rumtek Monastery; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        27.286,
        88.561
      ],
      [
        "Tashi Viewpoint",
        "Explore Tashi Viewpoint; check local visitor information before your visit.",
        "Nature",
        "14:00",
        0,
        27.37,
        88.614
      ]
    ]
  },
  "hyderabad": {
    "name": "Hyderabad",
    "lat": 17.385,
    "lon": 78.4867,
    "places": [
      [
        "Charminar",
        "Explore Charminar; check local visitor information before your visit.",
        "Culture",
        "09:00",
        25,
        17.3616,
        78.4747
      ],
      [
        "Golconda Fort",
        "Explore Golconda Fort; check local visitor information before your visit.",
        "Culture",
        "11:00",
        25,
        17.3833,
        78.4011
      ],
      [
        "Chowmahalla Palace",
        "Explore Chowmahalla Palace; check local visitor information before your visit.",
        "Culture",
        "14:00",
        100,
        17.3578,
        78.4717
      ]
    ]
  },
  "chennai": {
    "name": "Chennai",
    "lat": 13.0827,
    "lon": 80.2707,
    "places": [
      [
        "Marina Beach",
        "Explore Marina Beach; check local visitor information before your visit.",
        "Nature",
        "09:00",
        0,
        13.05,
        80.2824
      ],
      [
        "Kapaleeshwarar Temple",
        "Explore Kapaleeshwarar Temple; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        13.0336,
        80.2697
      ],
      [
        "Fort St George",
        "Explore Fort St George; check local visitor information before your visit.",
        "Culture",
        "14:00",
        15,
        13.0795,
        80.287
      ]
    ]
  },
  "paris": {
    "name": "Paris",
    "lat": 48.8566,
    "lon": 2.3522,
    "places": [
      [
        "Eiffel Tower",
        "Explore Eiffel Tower; check local visitor information before your visit.",
        "Attraction",
        "09:00",
        2500,
        48.8584,
        2.2945
      ],
      [
        "Louvre Museum",
        "Explore Louvre Museum; check local visitor information before your visit.",
        "Culture",
        "11:00",
        2500,
        48.8606,
        2.3376
      ],
      [
        "Notre Dame",
        "Explore Notre Dame; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        48.853,
        2.3499
      ]
    ]
  },
  "london": {
    "name": "London",
    "lat": 51.5072,
    "lon": -0.1276,
    "places": [
      [
        "Tower of London",
        "Explore Tower of London; check local visitor information before your visit.",
        "Culture",
        "09:00",
        3500,
        51.5081,
        -0.0759
      ],
      [
        "British Museum",
        "Explore British Museum; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        51.5194,
        -0.127
      ],
      [
        "Buckingham Palace",
        "Explore Buckingham Palace; check local visitor information before your visit.",
        "Attraction",
        "14:00",
        0,
        51.5014,
        -0.1419
      ]
    ]
  },
  "rome": {
    "name": "Rome",
    "lat": 41.9028,
    "lon": 12.4964,
    "places": [
      [
        "Colosseum",
        "Explore Colosseum; check local visitor information before your visit.",
        "Culture",
        "09:00",
        1800,
        41.8902,
        12.4922
      ],
      [
        "Trevi Fountain",
        "Explore Trevi Fountain; check local visitor information before your visit.",
        "Attraction",
        "11:00",
        0,
        41.9009,
        12.4833
      ],
      [
        "Pantheon",
        "Explore Pantheon; check local visitor information before your visit.",
        "Culture",
        "14:00",
        500,
        41.8986,
        12.4769
      ]
    ]
  },
  "barcelona": {
    "name": "Barcelona",
    "lat": 41.3874,
    "lon": 2.1686,
    "places": [
      [
        "Sagrada Familia",
        "Explore Sagrada Familia; check local visitor information before your visit.",
        "Culture",
        "09:00",
        2500,
        41.4036,
        2.1744
      ],
      [
        "Park Guell",
        "Explore Park Guell; check local visitor information before your visit.",
        "Nature",
        "11:00",
        1200,
        41.4145,
        2.1527
      ],
      [
        "Gothic Quarter",
        "Explore Gothic Quarter; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        41.3833,
        2.1761
      ]
    ]
  },
  "amsterdam": {
    "name": "Amsterdam",
    "lat": 52.3676,
    "lon": 4.9041,
    "places": [
      [
        "Rijksmuseum",
        "Explore Rijksmuseum; check local visitor information before your visit.",
        "Culture",
        "09:00",
        2500,
        52.36,
        4.8852
      ],
      [
        "Anne Frank House",
        "Explore Anne Frank House; check local visitor information before your visit.",
        "Culture",
        "11:00",
        1800,
        52.3752,
        4.884
      ],
      [
        "Canal Ring",
        "Explore Canal Ring; check local visitor information before your visit.",
        "Attraction",
        "14:00",
        0,
        52.3702,
        4.8952
      ]
    ]
  },
  "prague": {
    "name": "Prague",
    "lat": 50.0755,
    "lon": 14.4378,
    "places": [
      [
        "Prague Castle",
        "Explore Prague Castle; check local visitor information before your visit.",
        "Culture",
        "09:00",
        1500,
        50.0909,
        14.4005
      ],
      [
        "Charles Bridge",
        "Explore Charles Bridge; check local visitor information before your visit.",
        "Attraction",
        "11:00",
        0,
        50.0865,
        14.4114
      ],
      [
        "Old Town Square",
        "Explore Old Town Square; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        50.087,
        14.4213
      ]
    ]
  },
  "vienna": {
    "name": "Vienna",
    "lat": 48.2082,
    "lon": 16.3738,
    "places": [
      [
        "Schonbrunn Palace",
        "Explore Schonbrunn Palace; check local visitor information before your visit.",
        "Culture",
        "09:00",
        1800,
        48.1845,
        16.3122
      ],
      [
        "St Stephens Cathedral",
        "Explore St Stephens Cathedral; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        48.2085,
        16.3731
      ],
      [
        "Belvedere Palace",
        "Explore Belvedere Palace; check local visitor information before your visit.",
        "Culture",
        "14:00",
        1800,
        48.1915,
        16.3808
      ]
    ]
  },
  "istanbul": {
    "name": "Istanbul",
    "lat": 41.0082,
    "lon": 28.9784,
    "places": [
      [
        "Hagia Sophia",
        "Explore Hagia Sophia; check local visitor information before your visit.",
        "Culture",
        "09:00",
        0,
        41.0086,
        28.9802
      ],
      [
        "Blue Mosque",
        "Explore Blue Mosque; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        41.0054,
        28.9768
      ],
      [
        "Topkapi Palace",
        "Explore Topkapi Palace; check local visitor information before your visit.",
        "Culture",
        "14:00",
        1800,
        41.0115,
        28.9833
      ]
    ]
  },
  "dubai": {
    "name": "Dubai",
    "lat": 25.2048,
    "lon": 55.2708,
    "places": [
      [
        "Burj Khalifa",
        "Explore Burj Khalifa; check local visitor information before your visit.",
        "Attraction",
        "09:00",
        3500,
        25.1972,
        55.2744
      ],
      [
        "Dubai Mall",
        "Explore Dubai Mall; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        25.1985,
        55.2796
      ],
      [
        "Dubai Creek",
        "Explore Dubai Creek; check local visitor information before your visit.",
        "Nature",
        "14:00",
        0,
        25.257,
        55.307
      ]
    ]
  },
  "singapore": {
    "name": "Singapore",
    "lat": 1.3521,
    "lon": 103.8198,
    "places": [
      [
        "Gardens by the Bay",
        "Explore Gardens by the Bay; check local visitor information before your visit.",
        "Nature",
        "09:00",
        2500,
        1.2816,
        103.8636
      ],
      [
        "Marina Bay Sands SkyPark",
        "Explore Marina Bay Sands SkyPark; check local visitor information before your visit.",
        "Attraction",
        "11:00",
        3500,
        1.2834,
        103.8607
      ],
      [
        "Merlion Park",
        "Explore Merlion Park; check local visitor information before your visit.",
        "Attraction",
        "14:00",
        0,
        1.2868,
        103.8545
      ]
    ]
  },
  "bangkok": {
    "name": "Bangkok",
    "lat": 13.7563,
    "lon": 100.5018,
    "places": [
      [
        "Grand Palace",
        "Explore Grand Palace; check local visitor information before your visit.",
        "Culture",
        "09:00",
        1500,
        13.75,
        100.4913
      ],
      [
        "Wat Pho",
        "Explore Wat Pho; check local visitor information before your visit.",
        "Culture",
        "11:00",
        600,
        13.7465,
        100.4927
      ],
      [
        "Wat Arun",
        "Explore Wat Arun; check local visitor information before your visit.",
        "Culture",
        "14:00",
        300,
        13.7437,
        100.4889
      ]
    ]
  },
  "kuala-lumpur": {
    "name": "Kuala Lumpur",
    "lat": 3.139,
    "lon": 101.6869,
    "places": [
      [
        "Petronas Towers",
        "Explore Petronas Towers; check local visitor information before your visit.",
        "Attraction",
        "09:00",
        1800,
        3.1579,
        101.7116
      ],
      [
        "Batu Caves",
        "Explore Batu Caves; check local visitor information before your visit.",
        "Nature",
        "11:00",
        0,
        3.2379,
        101.684
      ],
      [
        "Merdeka Square",
        "Explore Merdeka Square; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        3.1478,
        101.6933
      ]
    ]
  },
  "tokyo": {
    "name": "Tokyo",
    "lat": 35.6762,
    "lon": 139.6503,
    "places": [
      [
        "Sensoji Temple",
        "Explore Sensoji Temple; check local visitor information before your visit.",
        "Culture",
        "09:00",
        0,
        35.7148,
        139.7967
      ],
      [
        "Meiji Jingu",
        "Explore Meiji Jingu; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        35.6764,
        139.6993
      ],
      [
        "Shibuya Crossing",
        "Explore Shibuya Crossing; check local visitor information before your visit.",
        "Attraction",
        "14:00",
        0,
        35.6595,
        139.7005
      ]
    ]
  },
  "seoul": {
    "name": "Seoul",
    "lat": 37.5665,
    "lon": 126.978,
    "places": [
      [
        "Gyeongbokgung Palace",
        "Explore Gyeongbokgung Palace; check local visitor information before your visit.",
        "Culture",
        "09:00",
        250,
        37.5796,
        126.977
      ],
      [
        "Bukchon Hanok Village",
        "Explore Bukchon Hanok Village; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        37.5826,
        126.983
      ],
      [
        "N Seoul Tower",
        "Explore N Seoul Tower; check local visitor information before your visit.",
        "Attraction",
        "14:00",
        1500,
        37.5512,
        126.9882
      ]
    ]
  },
  "hong-kong": {
    "name": "Hong Kong",
    "lat": 22.3193,
    "lon": 114.1694,
    "places": [
      [
        "Victoria Peak",
        "Explore Victoria Peak; check local visitor information before your visit.",
        "Nature",
        "09:00",
        1000,
        22.2759,
        114.1455
      ],
      [
        "Tsim Sha Tsui Promenade",
        "Explore Tsim Sha Tsui Promenade; check local visitor information before your visit.",
        "Nature",
        "11:00",
        0,
        22.293,
        114.1722
      ],
      [
        "Tian Tan Buddha",
        "Explore Tian Tan Buddha; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        22.254,
        113.905
      ]
    ]
  },
  "new-york": {
    "name": "New York",
    "lat": 40.7128,
    "lon": -74.006,
    "places": [
      [
        "Central Park",
        "Explore Central Park; check local visitor information before your visit.",
        "Nature",
        "09:00",
        0,
        40.7829,
        -73.9654
      ],
      [
        "Statue of Liberty",
        "Explore Statue of Liberty; check local visitor information before your visit.",
        "Attraction",
        "11:00",
        2500,
        40.6892,
        -74.0445
      ],
      [
        "Metropolitan Museum",
        "Explore Metropolitan Museum; check local visitor information before your visit.",
        "Culture",
        "14:00",
        2500,
        40.7794,
        -73.9632
      ]
    ]
  },
  "san-francisco": {
    "name": "San Francisco",
    "lat": 37.7749,
    "lon": -122.4194,
    "places": [
      [
        "Golden Gate Bridge",
        "Explore Golden Gate Bridge; check local visitor information before your visit.",
        "Attraction",
        "09:00",
        0,
        37.8199,
        -122.4783
      ],
      [
        "Fishermans Wharf",
        "Explore Fishermans Wharf; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        37.808,
        -122.4177
      ],
      [
        "Alcatraz Island",
        "Explore Alcatraz Island; check local visitor information before your visit.",
        "Culture",
        "14:00",
        4000,
        37.8267,
        -122.423
      ]
    ]
  },
  "los-angeles": {
    "name": "Los Angeles",
    "lat": 34.0522,
    "lon": -118.2437,
    "places": [
      [
        "Griffith Observatory",
        "Explore Griffith Observatory; check local visitor information before your visit.",
        "Attraction",
        "09:00",
        0,
        34.1184,
        -118.3004
      ],
      [
        "Getty Center",
        "Explore Getty Center; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        34.078,
        -118.4741
      ],
      [
        "Santa Monica Pier",
        "Explore Santa Monica Pier; check local visitor information before your visit.",
        "Attraction",
        "14:00",
        0,
        34.0094,
        -118.4973
      ]
    ]
  },
  "cape-town": {
    "name": "Cape Town",
    "lat": -33.9249,
    "lon": 18.4241,
    "places": [
      [
        "Table Mountain",
        "Explore Table Mountain; check local visitor information before your visit.",
        "Nature",
        "09:00",
        2500,
        -33.9628,
        18.4098
      ],
      [
        "V&A Waterfront",
        "Explore V&A Waterfront; check local visitor information before your visit.",
        "Culture",
        "11:00",
        0,
        -33.9036,
        18.4208
      ],
      [
        "Kirstenbosch Garden",
        "Explore Kirstenbosch Garden; check local visitor information before your visit.",
        "Nature",
        "14:00",
        800,
        -33.9881,
        18.432
      ]
    ]
  },
  "cairo": {
    "name": "Cairo",
    "lat": 30.0444,
    "lon": 31.2357,
    "places": [
      [
        "Pyramids of Giza",
        "Explore Pyramids of Giza; check local visitor information before your visit.",
        "Culture",
        "09:00",
        1500,
        29.9792,
        31.1342
      ],
      [
        "Egyptian Museum",
        "Explore Egyptian Museum; check local visitor information before your visit.",
        "Culture",
        "11:00",
        1200,
        30.0478,
        31.2336
      ],
      [
        "Khan el-Khalili",
        "Explore Khan el-Khalili; check local visitor information before your visit.",
        "Culture",
        "14:00",
        0,
        30.0478,
        31.262
      ]
    ]
  },
  "sydney": {
    "name": "Sydney",
    "lat": -33.8688,
    "lon": 151.2093,
    "places": [
      [
        "Sydney Opera House",
        "Explore Sydney Opera House; check local visitor information before your visit.",
        "Culture",
        "09:00",
        0,
        -33.8568,
        151.2153
      ],
      [
        "Harbour Bridge",
        "Explore Harbour Bridge; check local visitor information before your visit.",
        "Attraction",
        "11:00",
        0,
        -33.8523,
        151.2108
      ],
      [
        "Bondi Beach",
        "Explore Bondi Beach; check local visitor information before your visit.",
        "Nature",
        "14:00",
        0,
        -33.8915,
        151.2767
      ]
    ]
  }
});
  // Merge the separate catalogue so every Explore destination has a curated starter library.
  Object.assign(destinations, window.TRAVLZI_CURATED_DESTINATIONS || {});
  // The expanded directory powers autocomplete only; it does not pretend every
  // listed place already has a curated activity guide or verified coordinates.
  // Keep the canonical spelling available to the planner while preserving legacy Pondicherry data.
  if (destinations.pondicherry && !destinations.puducherry) {
    destinations.puducherry = { ...destinations.pondicherry, name: "Puducherry" };
  }
  const discoveredDestinations = Object.create(null);
  const PLACE_ALIASES = {"bangalore":"Bengaluru","bengaluru":"Bengaluru","bombay":"Mumbai","mumbai":"Mumbai","madras":"Chennai","chennai":"Chennai","calcutta":"Kolkata","kolkata":"Kolkata","mysore":"Mysuru","mysuru":"Mysuru","pondicherry":"Puducherry","puducherry":"Puducherry","cochin":"Kochi","kochi":"Kochi","trivandrum":"Thiruvananthapuram","thiruvananthapuram":"Thiruvananthapuram","banaras":"Varanasi","benares":"Varanasi","kashi":"Varanasi","varanasi":"Varanasi","ooty":"Ooty","udhagamandalam":"Ooty","gurgaon":"Gurugram","gurugram":"Gurugram","calicut":"Kozhikode","kozhikode":"Kozhikode","alleppey":"Alappuzha","alappuzha":"Alappuzha","trichur":"Thrissur","thrissur":"Thrissur","new delhi":"Delhi","dilli":"Delhi","new york":"New York City","new york city":"New York City","nyc":"New York City","kl":"Kuala Lumpur","hk":"Hong Kong","agatti":"Agatti Island"};
  const normalisePlaceInput = value => {const raw=String(value||"").trim().replace(/\s+/g," ");return PLACE_ALIASES[raw.toLowerCase()]||raw;};
  function refreshPlaceSuggestions(inputId,listId){
    const input=$(inputId),list=$(listId);if(!input||!list)return;
    const query=input.value.trim().toLowerCase();list.replaceChildren();if(query.length<2)return;
    const names=Array.from(new Set(Object.values(destinations).map(item=>item.name).filter(Boolean).concat((window.TRAVLZI_DESTINATION_CATALOGUE||[]).map(item=>item.name))));
    const matches=names.filter(name=>name.toLowerCase().includes(query));
    const aliasMatches=Object.entries(PLACE_ALIASES).filter(([alias,canonical])=>alias.includes(query)&&names.some(name=>name.toLowerCase()===canonical.toLowerCase()));
    const options=[...matches.map(name=>({value:name,label:""})),...aliasMatches.map(([alias,canonical])=>({value:alias,label:canonical+" · alternate name"}))];
    const seen=new Set();options.sort((a,b)=>(a.value.toLowerCase().startsWith(query)?0:1)-(b.value.toLowerCase().startsWith(query)?0:1)||a.label.localeCompare(b.label)||a.value.localeCompare(b.value)).filter(option=>{const key=option.value.toLowerCase();if(seen.has(key))return false;seen.add(key);return true;}).slice(0,8).forEach(item=>{const option=document.createElement("option");option.value=item.value;if(item.label)option.label=item.label;list.append(option);});
  }
  function bindPlaceAutocomplete(inputId,listId){
    const input=$(inputId);if(!input)return;
    input.addEventListener("focus",()=>refreshPlaceSuggestions(inputId,listId));
    input.addEventListener("input",()=>refreshPlaceSuggestions(inputId,listId));
    input.addEventListener("change",()=>{input.value=normalisePlaceInput(input.value);refreshPlaceSuggestions(inputId,listId);});
    input.addEventListener("blur",()=>{input.value=normalisePlaceInput(input.value);});
  }
  const state = {trip:null,map:null,markers:[],route:null,dragId:null,toastTimer:null,customCenter:null,currencyRates:{INR:1},currencyRateDate:null,geoLookupFor:null,lastGeocodeAt:0,budgetLimitedDays:0,pricingEstimate:null,pricingLoading:false,pricingRequestId:0,activityBudgetPerPerson:null,minimumRequiredPerPerson:null};
  const RATE_CACHE_KEY="travlzi.currencyRates.v1";
  const supportedCurrencies=["INR","USD","EUR","GBP","AED","SGD","AUD","CAD","JPY","THB","LKR","MYR"];
  const currencyNames={INR:"Indian Rupee",USD:"US Dollar",EUR:"Euro",GBP:"British Pound",AED:"UAE Dirham",SGD:"Singapore Dollar",AUD:"Australian Dollar",CAD:"Canadian Dollar",JPY:"Japanese Yen",THB:"Thai Baht",LKR:"Sri Lankan Rupee",MYR:"Malaysian Ringgit"};
  function applyLanguage(){
    const lang=state.trip?.language||"en";
    document.documentElement.lang=localeByLanguage[lang]||lang;
    document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n);});
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{el.placeholder=t(el.dataset.i18nPlaceholder);});
    $("language-select").value=lang;
    syncCurrencyLabels();
  }
  function syncComponentEstimate(){
    const maxBudget=Number(state.trip?.budget)||0;
    const fallback=maxBudget*0.35;
    const perPerson=Math.max(0,Number(state.activityBudgetPerPerson??fallback));
    const travellers=Number(state.trip?.travellers)||1;
    const output=$("component-estimate");
    if(output)output.textContent="Estimated activity allowance after travel, stay and essentials: "+money(perPerson)+" per person · "+money(perPerson*travellers)+" for "+travellers+" traveller"+(travellers===1?"":"s");
  }
  const COST_BENCHMARK_DATE="Illustrative planning rates";
  const DESTINATION_COST_TIERS={
    goa:"indiaLeisure",kerala:"indiaLeisure",pondicherry:"indiaLeisure",agatti:"indiaIsland",
    jaipur:"indiaLeisure",mysuru:"indiaStandard",varanasi:"indiaStandard",udaipur:"indiaLeisure",
    rishikesh:"indiaLeisure",darjeeling:"indiaLeisure",bengaluru:"indiaMetro",mumbai:"indiaMetro",
    delhi:"indiaMetro",agra:"indiaStandard",jodhpur:"indiaLeisure",jaisalmer:"indiaLeisure",
    amritsar:"indiaStandard",shimla:"indiaLeisure",manali:"indiaLeisure",srinagar:"indiaLeisure",
    leh:"indiaRemote",kolkata:"indiaMetro",gangtok:"indiaLeisure",hyderabad:"indiaMetro",
    chennai:"indiaMetro",bali:"southAsia",singapore:"southAsia",bangkok:"southAsia",
    "kuala-lumpur":"southAsia",dubai:"southAsia",kyoto:"eastAsia",tokyo:"eastAsia",
    seoul:"eastAsia","hong-kong":"eastAsia","new-york-city":"longHaul",
    london:"longHaul",barcelona:"longHaul",amsterdam:"longHaul",prague:"longHaul",
    vienna:"longHaul","san-francisco":"longHaul","los-angeles":"longHaul",
    sydney:"longHaul",paris:"longHaul",rome:"longHaul",istanbul:"longHaul",
    cairo:"longHaul","cape-town":"longHaul",interlaken:"premiumLongHaul",inverness:"premiumLongHaul"
  };
  const COST_RATE_PROFILES={
    indiaStandard:{travel:[4500,9000],room:[2200,4200],local:[18,28],meal:[750,1250]},
    indiaMetro:{travel:[5500,11500],room:[3000,6000],local:[22,36],meal:[950,1550]},
    indiaLeisure:{travel:[6000,12500],room:[3200,6200],local:[24,40],meal:[900,1550]},
    indiaIsland:{travel:[13000,24000],room:[4200,7800],local:[35,58],meal:[1100,1800]},
    indiaRemote:{travel:[11000,21000],room:[3800,7200],local:[32,55],meal:[1000,1700]},
    southAsia:{travel:[18000,36000],room:[4200,8200],local:[38,65],meal:[1200,2100]},
    eastAsia:{travel:[30000,56000],room:[6500,12500],local:[55,95],meal:[1600,2800]},
    longHaul:{travel:[48000,90000],room:[8500,16500],local:[75,130],meal:[2300,4200]},
    premiumLongHaul:{travel:[60000,110000],room:[11000,22000],local:[90,155],meal:[2800,4800]}
  };
  function estimateRouteKm(points,center){
    const coords=points.filter(p=>Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lon)));
    const origin=center&&Number.isFinite(Number(center.lat))&&Number.isFinite(Number(center.lon))?{lat:Number(center.lat),lon:Number(center.lon)}:null;
    if(!coords.length)return 7;
    const distance=(a,b)=>{
      const rad=value=>value*Math.PI/180,earth=6371;
      const dLat=rad(b.lat-a.lat),dLon=rad(b.lon-a.lon);
      const h=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;
      return earth*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
    };
    // This card reports the local sightseeing route only. Do not add a
    // destination-centre round trip: it is not a real stop and inflates each day.
    let km=0,previous=coords[0];
    for(let i=1;i<coords.length;i++){km+=distance(previous,coords[i]);previous=coords[i];}
    return Math.max(4,km*1.28);
  }
  function buildBenchmarkEstimate(trip){
    const key=tripKey(trip.destination)||String(trip.destination||"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"-");
    const tier=DESTINATION_COST_TIERS[key]||"indiaStandard";
    const profile=COST_RATE_PROFILES[tier];
    const travellers=Math.max(1,Number(trip.travellers)||1),rooms=Math.max(1,Math.ceil(travellers/2));
    const start=trip.startDate?new Date(trip.startDate+"T12:00:00"):null;
    const end=trip.endDate?new Date(trip.endDate+"T12:00:00"):null;
    const nights=start&&end&&!Number.isNaN(start.getTime())&&!Number.isNaN(end.getTime())?Math.max(0,Math.round((end-start)/86400000)):2;
    const days=Math.max(1,Array.isArray(trip.days)&&trip.days.length?trip.days.length:nights+1);
    const destinationData=destinations[key]||destinations[tripKey(trip.destination)]||null;
    const center=destinationData?{lat:destinationData.lat,lon:destinationData.lon}:null;
    const range=(min,max)=>({min:Math.round(min),max:Math.round(max)});
    const travel=range(...profile.travel),roomNight=range(...profile.room);
    const accommodation=range(roomNight.min*rooms*nights,roomNight.max*rooms*nights);
    const hotelPerPerson=range(accommodation.min/travellers,accommodation.max/travellers);
    const meals=range(profile.meal[0]*days,profile.meal[1]*days);
    const dailyRoutes=(trip.days||[]).map((day,index)=>{
      const km=estimateRouteKm(day.activities||[],center);
      const local=range(Math.max(160,km*profile.local[0]),Math.max(260,km*profile.local[1]));
      const activityCost=(day.activities||[]).reduce((sum,item)=>sum+Math.max(0,Number(item.cost)||0),0);
      const meal=range(profile.meal[0],profile.meal[1]);
      const stay=index<Math.max(0,days-1)?range(roomNight.min*rooms/travellers,roomNight.max*rooms/travellers):range(0,0);
      const outbound=index===0?range(travel.min/2,travel.max/2):range(0,0);
      const inbound=index===days-1?range(travel.min/2,travel.max/2):range(0,0);
      const activityRange=range(activityCost,activityCost);
      const dailyMin=local.min+meal.min+activityRange.min+stay.min+outbound.min+inbound.min;
      const dailyMax=local.max+meal.max+activityRange.max+stay.max+outbound.max+inbound.max;
      return {date:day.date||"",distanceKm:Math.round(km),localTransport:local,meals:meal,activities:activityRange,accommodation:stay,outbound,inbound,dailyTotal:range(dailyMin,dailyMax)};
    });
    const sumRange=(field)=>range(dailyRoutes.reduce((sum,d)=>sum+d[field].min,0),dailyRoutes.reduce((sum,d)=>sum+d[field].max,0));
    const localTransport=sumRange("localTransport");
    const activityTotal=sumRange("activities");
    const mealTotal=sumRange("meals");
    const travelAndStayMin=travel.min+hotelPerPerson.min;
    const travelAndStayMax=travel.max+hotelPerPerson.max;
    const subtotalMin=travelAndStayMin+localTransport.min+activityTotal.min+mealTotal.min;
    const subtotalMax=travelAndStayMax+localTransport.max+activityTotal.max+mealTotal.max;
    const contingency=range(subtotalMin*.1,subtotalMax*.1);
    return {
      source:"benchmark",benchmarkDate:COST_BENCHMARK_DATE,tier,
      tripEstimate:{
        source:"benchmark",benchmarkDate:COST_BENCHMARK_DATE,travellers,nights,roomsNeeded:rooms,
        flightsReturnPerPerson:travel,hotelPerRoomPerNight:roomNight,
        hotelPerPersonForTrip:hotelPerPerson,activitiesPerPersonForTrip:activityTotal,
        mealsPerPersonForTrip:mealTotal,localTransportPerPersonForTrip:localTransport,
        contingencyPerPerson:contingency,dailyRoutes,
        groupComponents:{flightsReturn:range(travel.min*travellers,travel.max*travellers),accommodation}
      }
    };
  }
  function singleEstimate(range){
    const low=Math.max(0,Number(range?.min)||0),high=Math.max(low,Number(range?.max)||low);
    return Math.round(((low+high)/2)/100)*100;
  }
  const BUDGET_TIER_MULTIPLIERS={economy:1.15,premium:1.75,luxury:2.6};
  function minimumBudgetForTrip(trip){
    const count=Math.max(1,Math.round((new Date(trip.endDate+"T12:00:00")-new Date(trip.startDate+"T12:00:00"))/86400000)+1);
    const days=Array.from({length:count},(_,index)=>({date:addDays(trip.startDate,index),activities:[]}));
    const estimate=buildBenchmarkEstimate({...trip,days}).tripEstimate;
    return singleEstimate(estimate.flightsReturnPerPerson)+singleEstimate(estimate.hotelPerPersonForTrip)+singleEstimate(estimate.mealsPerPersonForTrip)+singleEstimate(estimate.localTransportPerPersonForTrip)+singleEstimate(estimate.contingencyPerPerson)+Math.round(estimate.nights*500);
  }
  function applyBudgetTier(trip){
    const tier=Object.hasOwn(BUDGET_TIER_MULTIPLIERS,trip.budgetTier)?trip.budgetTier:"economy";
    const base=minimumBudgetForTrip(trip);trip.budgetTier=tier;trip.budgetMin=base;
    trip.budget=Math.round(base*BUDGET_TIER_MULTIPLIERS[tier]/100)*100;return trip.budget;
  }
  function createDayTravelCost(day,index){
    const estimate=state.pricingEstimate?.tripEstimate;
    const route=estimate?.dailyRoutes?.[index];
    if(!route||!Number.isFinite(Number(route.distanceKm)))return null;
    const panel=document.createElement("div");
    panel.className="day-route-cost";
    panel.setAttribute("aria-label","Estimated distance covered on Day "+(index+1));
    const title=document.createElement("strong");
    title.textContent="Distance covered · approx. "+Number(route.distanceKm).toLocaleString("en-IN")+" km";
    const note=document.createElement("small");
    note.textContent="Estimated from the planned stops; actual road distance may vary.";
    panel.append(title,note);
    return panel;
  }
  function createItineraryTravelCosts(){
    const estimate=state.pricingEstimate?.tripEstimate;
    if(!estimate)return null;
    const travellers=Math.max(1,Number(estimate.travellers)||Number(state.trip.travellers)||1);
    const perPersonTotal=
      singleEstimate(estimate.flightsReturnPerPerson)
      +singleEstimate(estimate.hotelPerPersonForTrip)
      +singleEstimate(estimate.activitiesPerPersonForTrip)
      +singleEstimate(estimate.mealsPerPersonForTrip)
      +singleEstimate(estimate.localTransportPerPersonForTrip)
      +singleEstimate(estimate.contingencyPerPerson);
    const groupTotal=perPersonTotal*travellers;
    const panel=document.createElement("section");
    panel.className="itinerary-travel-costs itinerary-trip-total";
    panel.setAttribute("aria-label","Estimated total trip cost for the group");
    const heading=document.createElement("div");
    heading.className="itinerary-travel-costs-heading";
    const title=document.createElement("strong");
    title.textContent="Estimated total trip expense";
    const note=document.createElement("small");
    note.textContent=travellers+" traveller"+(travellers===1?"":"s")+" · indicative planning estimate · not live prices";
    heading.append(title,note);
    const totalBox=document.createElement("div");
    totalBox.className="itinerary-trip-grand-total";
    const amount=document.createElement("strong");
    amount.textContent=money(groupTotal);
    totalBox.append(amount);
    panel.append(heading,totalBox);
    return panel;
  }
  function renderTripCostEstimate(){
    const estimate=state.pricingEstimate?.tripEstimate;
    if(!estimate){
      state.minimumRequiredPerPerson=null;
      const minimumField=$("budget-min");if(minimumField){minimumField.readOnly=false;minimumField.placeholder="Enter your minimum";}
      syncCurrencyLabels();return;
    }
    const total=singleEstimate(estimate.flightsReturnPerPerson)
      +singleEstimate(estimate.hotelPerPersonForTrip)
      +singleEstimate(estimate.activitiesPerPersonForTrip)
      +singleEstimate(estimate.mealsPerPersonForTrip)
      +singleEstimate(estimate.localTransportPerPersonForTrip)
      +singleEstimate(estimate.contingencyPerPerson);
    state.minimumRequiredPerPerson=total;
    state.trip.budgetMin=total;
    const minimumField=$("budget-min");
    if(minimumField){minimumField.readOnly=true;minimumField.value=Math.ceil(fromINR(total));}
    syncCurrencyLabels();
  }
  async function loadTripCostEstimate(options={}){
    const requestId=++state.pricingRequestId;
    const rebuildItinerary=options.rebuildItinerary===true;
    const trip=state.trip;
    state.pricingLoading=true;
    state.pricingEstimate=buildBenchmarkEstimate(trip);
    const estimate=state.pricingEstimate.tripEstimate;
    const minimumRequired=singleEstimate(estimate.flightsReturnPerPerson)
      +singleEstimate(estimate.hotelPerPersonForTrip)
      +singleEstimate(estimate.activitiesPerPersonForTrip)
      +singleEstimate(estimate.mealsPerPersonForTrip)
      +singleEstimate(estimate.localTransportPerPersonForTrip)
      +singleEstimate(estimate.contingencyPerPerson);
    state.minimumRequiredPerPerson=minimumRequired;
    state.trip.budgetMin=minimumRequired;
    applyBudgetTier(state.trip);
    $("budget-min").value=Math.round(fromINR(state.trip.budgetMin));
    $("budget-max").value=Math.round(fromINR(state.trip.budget));
    const minimumField=$("budget-min");
    if(minimumField){minimumField.readOnly=true;minimumField.value=Math.ceil(fromINR(minimumRequired));}
    const fixedCosts=singleEstimate(estimate.flightsReturnPerPerson)
      +singleEstimate(estimate.hotelPerPersonForTrip)
      +singleEstimate(estimate.mealsPerPersonForTrip)
      +singleEstimate(estimate.localTransportPerPersonForTrip)
      +singleEstimate(estimate.contingencyPerPerson);
    state.activityBudgetPerPerson=Math.max(0,(Number(state.trip.budget)||0)-fixedCosts);
    state.trip.selectedComponents={flight:true,hotel:true,activities:true};
    syncComponentEstimate();
    if(rebuildItinerary){
      state.trip.generation=null;state.trip.aiSummary="";state.trip.aiStatusNote="";state.trip.aiRecommendations=[];state.trip.travelAccess=null;state.trip.aiBudgetNotes="";
      state.trip.days=buildDays(state.trip);
      state.trip.ideas=[];
      state.pricingEstimate=buildBenchmarkEstimate(state.trip);
      render();save(true);
    }else{
      renderTripCostEstimate();renderDays();
    }
    state.pricingLoading=false;
  }
  function syncCurrencyLabels(){
    const requested=state.trip?.currency||"INR";
    const code=state.currencyRates?.[requested]?requested:"INR";
    $("budget-min-input-label").textContent=(state.minimumRequiredPerPerson===null?"Your minimum budget (":"Estimated minimum required per person (")+code+")";
    $("budget-max-input-label").textContent="Maximum budget per person ("+code+")";
    $("activity-cost-label").textContent=t("estimatedCost")+" ("+code+")";
    if($("expense-amount-label"))$("expense-amount-label").textContent=t("expenseAmount")+" ("+code+")";
  }
  async function loadCurrencyRates(){
    $("currency-select").disabled=true;
    try{
      const cached=JSON.parse(localStorage.getItem(RATE_CACHE_KEY)||"null");
      if(cached&&cached.rates&&cached.rates.INR===undefined){
        state.currencyRates={INR:1,...cached.rates};
        state.currencyRateDate=cached.date||"";
      }
      const fresh=cached&&cached.savedAt&&(Date.now()-cached.savedAt)<20*60*60*1000;
      if(!fresh){
        const response=await fetch("https://open.er-api.com/v6/latest/INR");
        if(!response.ok)throw new Error("Currency service returned "+response.status);
        const data=await response.json();
        if(data.result!=="success"||!data.rates)throw new Error("Currency rates unavailable");
        state.currencyRates={INR:1,...data.rates};
        state.currencyRateDate=data.time_last_update_utc||data.time_last_update||"";
        localStorage.setItem(RATE_CACHE_KEY,JSON.stringify({rates:data.rates,date:state.currencyRateDate,savedAt:Date.now()}));
      }
      if(!state.currencyRates[state.trip.currency])state.trip.currency="INR";
      $("currency-select").value=state.trip.currency;
      $("currency-select").disabled=false;
      $("currency-rate-note").textContent=state.trip.currency==="INR"?"Amounts shown in INR.":("INR conversion rates · "+(state.currencyRateDate||"latest available"));
      syncCurrencyLabels();setFormFromTrip();render();
    }catch(error){
      console.warn("Currency conversion rates unavailable.",error);
      if(!state.currencyRates[state.trip.currency])state.trip.currency="INR";
      $("currency-select").value=state.trip.currency;$("currency-select").disabled=false;
      $("currency-rate-note").textContent=state.trip.currency==="INR"?"Currency rates unavailable. Showing INR.":"Showing the last cached conversion rate.";
      syncCurrencyLabels();setFormFromTrip();render();
    }
  }
  function changeCurrency(code){
    if(!supportedCurrencies.includes(code)||!state.currencyRates[code]){
      $("currency-select").value=state.trip.currency||"INR";
      toast("This currency rate is not available right now.");return;
    }
    const budgetMinInr=toINR($("budget-min").value);
    const budgetMaxInr=toINR($("budget-max").value);
    let activityCostInr=null,expenseAmountInr=null;
    if($("activity-dialog").open)activityCostInr=toINR($("activity-cost").value);
    if($("expense-amount")&&$("expense-amount").value!=="")expenseAmountInr=toINR($("expense-amount").value);
    state.trip.budgetMin=budgetMinInr;state.trip.budget=budgetMaxInr;state.trip.currency=code;
    $("budget-min").value=Math.round(fromINR(state.trip.budgetMin));
    $("budget-max").value=Math.round(fromINR(state.trip.budget));
    if(activityCostInr!==null)$("activity-cost").value=Math.round(fromINR(activityCostInr));
     if(expenseAmountInr!==null)$("expense-amount").value=fromINR(expenseAmountInr).toFixed(2);
    $("currency-select").value=code;
    $("currency-rate-note").textContent=code==="INR"?"Amounts shown in INR.":("INR conversion rates · "+(state.currencyRateDate||"latest available"));
    syncCurrencyLabels();applyLanguage();render();save(true);
  }
  function changeLanguage(code){
    if(!dictionaries[code])return;
    state.trip.language=code;applyLanguage();render();save(true);
  }
  function normaliseChildAges(ages){return (Array.isArray(ages)?ages:[]).slice(0,998).map(age=>Math.max(0,Math.min(17,Math.round(Number(age)||0))));}
  function partyAgeOptions(selected){return Array.from({length:18},(_,age)=>'<option value="'+age+'"'+(age===selected?' selected':'')+'>'+(age===0?'Under 1':age+' years')+'</option>').join('');}
  function renderPartyPicker(adults,ages){
    const safeAdults=Math.max(1,Math.min(999,Math.round(Number(adults)||1))),safeAges=normaliseChildAges(ages);
    $('adults').value=String(safeAdults);$('child-ages').value=safeAges.join(',');$('travellers').value=String(safeAdults+safeAges.length);
    $('planner-adults-count').textContent=String(safeAdults);$('planner-children-count').textContent=String(safeAges.length);
    const partySummary=safeAdults+' adult'+(safeAdults===1?'':'s')+(safeAges.length?' · '+safeAges.length+' child'+(safeAges.length===1?'':'ren'):'');
    $('party-picker-summary').textContent=partySummary;
    $('planner-child-age-fields').innerHTML=safeAges.map((age,index)=>'<label class="planner-child-age"><span>Child '+(index+1)+' age</span><select data-planner-child-age="'+index+'" aria-label="Child '+(index+1)+' age">'+partyAgeOptions(age)+'</select></label>').join('');
    document.querySelectorAll('[data-planner-adjust]').forEach(button=>{const kind=button.dataset.plannerAdjust,step=Number(button.dataset.step);button.disabled=kind==='adults'?(safeAdults+step<1||safeAdults+safeAges.length+step>999):(safeAges.length+step<0||safeAges.length+step>998||safeAdults+safeAges.length+step>999);});
  }
  function readPartyFromForm(){return {adults:Math.max(1,Number($('adults').value)||1),childAges:normaliseChildAges(($('child-ages').value||'').split(',').filter(value=>value!==''))};}
  function defaultTrip(){
    const start=addDays(iso(today),14),end=addDays(start,2);
    return {destination:"Goa",origin:"Bengaluru",startDate:start,endDate:end,travellers:2,adults:2,childAges:[],travelStyle:"balanced",travelParty:"mixed",interests:[],budgetTier:"economy",budgetMin:10000,budget:25000,selectedComponents:{flight:true,hotel:true,activities:true},currency:"INR",language:"en",days:[],ideas:[],expenses:[],updatedAt:null};
  }
  function tripKey(destination){
    const canonical=normalisePlaceInput(destination);
    const key=String(canonical||"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    if(!key)return null;
    if(key.includes("pondicherry")||key.includes("puducherry"))return "pondicherry";
    return Object.keys(destinations).find(k=>key===k||key.includes(k)||destinations[k].name.toLowerCase().replace(/[^a-z0-9]+/g,"-")===key)||null;
  }
  function customPlaces(){return [];}
  const dayTools={defaults:{Food:60,Transport:45,Stay:30,Nature:90,Culture:90,Attraction:75,"Free time":60},defaultFor(c){return this.defaults[c]||90;},format(n){n=Math.max(0,Math.round(Number(n)||0));const h=Math.floor(n/60),m=n%60;return h?(m?h+"h "+m+"m":h+"h"):m+"m";},normalise(trip){(trip.days||[]).forEach((d,i)=>{if(!Array.isArray(d.activities))d.activities=[];d.activities.forEach(a=>{const n=Number(a.durationMinutes);a.durationMinutes=Number.isFinite(n)&&n>=15?Math.min(720,Math.round(n/15)*15):this.defaultFor(a.category);a.day=i;});});(trip.ideas||[]).forEach(a=>{const n=Number(a.durationMinutes);a.durationMinutes=Number.isFinite(n)&&n>=15?Math.min(720,Math.round(n/15)*15):this.defaultFor(a.category);a.day=-1;});return trip;},total(d){return (d.activities||[]).reduce((n,a)=>n+(Number(a.durationMinutes)||this.defaultFor(a.category)),0);}};
  function placementWarning(activity,dayIndex,ignoreId=null){
    const day=state.trip.days[dayIndex];if(!day)return "Choose a valid day for this place.";
    const existing=day.activities.filter(item=>item.id!==ignoreId&&!item.fixedBlock&&item.category!=="Transport");
    const total=existing.reduce((sum,item)=>sum+(Number(item.durationMinutes)||dayTools.defaultFor(item.category)),0);
    const duration=Number(activity.durationMinutes)||dayTools.defaultFor(activity.category);
    const warnings=[];
    if(total+duration>480)warnings.push("This day would have more than 8 hours of planned activities.");
    if((dayIndex===0||dayIndex===state.trip.days.length-1)&&total+duration+(existing.length?30:0)>210)warnings.push(dayIndex===0?"Day 1 sightseeing should fit between 2 PM and 6 PM; keep the morning free for arrival and relaxation.":"The last day should finish sightseeing before 2 PM so the afternoon stays free for lunch, packing, checkout and return travel.");
    const hasCoords=activity.lat!==null&&activity.lat!==undefined&&activity.lon!==null&&activity.lon!==undefined&&Number.isFinite(Number(activity.lat))&&Number.isFinite(Number(activity.lon));
    const located=existing.filter(item=>item.lat!==null&&item.lat!==undefined&&item.lon!==null&&item.lon!==undefined&&Number.isFinite(Number(item.lat))&&Number.isFinite(Number(item.lon)));
    if(hasCoords&&located.length){
      const nearest=Math.min(...located.map(item=>geoDistance(activity,item)));
      if(nearest>30)warnings.push("This place is about "+Math.round(nearest)+" km from the nearest stop on this day.");
    }else if(!hasCoords&&existing.length){
      warnings.push("We couldn't verify this place's distance from the day's route. Check the location before travelling.");
    }
    return warnings.length?warnings.join("\n\n")+"\n\nAdd it anyway?":"";
  }
  function rescheduleDay(dayIndex){
    const day=state.trip.days[dayIndex];if(!day)return;
    const lastIndex=state.trip.days.length-1;
    let clock=dayIndex===0?14*60:9*60,previous=null;
    day.activities.forEach(activity=>{
      if(activity.fixedBlock)return;
      if(activity.category==="Transport"){
        if(/^arrival:/i.test(activity.name||"")){activity.time=activity.time||"08:00";clock=Math.max(clock,8*60+(Number(activity.durationMinutes)||0));}
        else if(/^departure:/i.test(activity.name||"")){activity.time=activity.time||"15:30";}
        return;
      }
      if(previous){
        const distance=geoDistance(previous,activity);
        clock+=Number.isFinite(distance)&&distance>18?45:25;
      }
      if(clock>=12*60&&clock<13*60+30)clock=13*60+30;
      if(clock>=12*60&&clock<13*60+30)clock=13*60+30;
      activity.time=String(Math.floor(clock/60)).padStart(2,"0")+":"+String(clock%60).padStart(2,"0");
      activity.day=dayIndex;clock+=Number(activity.durationMinutes)||dayTools.defaultFor(activity.category);previous=activity;
    });
    const departure=day.activities.find(activity=>/^departure:/i.test(activity.name||""));
    if(departure){
      const latest=day.activities.filter(activity=>activity.category!=="Transport"&&!activity.fixedBlock).reduce((sum,a)=>Math.max(sum,(Number(a.time.slice(0,2))*60+Number(a.time.slice(3,5))+(Number(a.durationMinutes)||0))),9*60);
      const depart=14*60;
      departure.time=String(Math.floor(depart/60)).padStart(2,"0")+":"+String(depart%60).padStart(2,"0");
    }
    day.activities.sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
    day.plannedMinutes=dayTools.total(day);
    day.planningNote=dayIndex===0?"Day 1 · Arrival, hotel check-in and relaxation until 2 PM; sightseeing only in the afternoon."
      :dayIndex===lastIndex?"Last day · Morning activities only; lunch, packing, checkout and return journey from 2 PM."
      :"Schedule recalculated after your changes · "+day.activities.length+" stops. Check current opening hours and real travel times.";
  }
  function makeActivity(place,dayIndex){
    const suggestedDuration=Number(place[8]);
    const durationMinutes=Number.isFinite(suggestedDuration)&&suggestedDuration>=15?Math.min(720,Math.round(suggestedDuration/15)*15):dayTools.defaultFor(place[2]);
    return {id:uid(),name:place[0],note:place[1],category:place[2],time:place[3],cost:place[4],costKnown:place[7]!==false,lat:place[5],lon:place[6],durationMinutes,day:dayIndex};
  }
  function buildDays(trip,surprise=false){
    const count=Math.max(1,Math.min(14,Math.round((new Date(trip.endDate+"T12:00:00")-new Date(trip.startDate+"T12:00:00"))/86400000)+1));
    const key=tripKey(trip.destination),normalized=normalisePlaceInput(trip.destination).trim().toLowerCase();
    let discovered=discoveredDestinations[normalized];
    if(!discovered){
      try{
        const cached=JSON.parse(localStorage.getItem("travlzi.osm.places.v2."+normalized)||"null");
        if(cached&&Array.isArray(cached.places)&&cached.places.length){discovered=cached;discoveredDestinations[normalized]=cached;}
      }catch(error){}
    }
    const curated=key?destinations[key].places:customPlaces(trip.destination);
    const places=mergePlaceLibraries(curated,discovered&&discovered.places);
    const days=Array.from({length:count},(_,i)=>({date:addDays(trip.startDate,i),activities:[]}));
    const preferences={
      balanced:{Attraction:3,Culture:3,Food:3,Nature:3,"Free time":2,Stay:1,Transport:1},
      relaxed:{Nature:5,"Free time":5,Food:4,Culture:3,Attraction:2,Stay:2,Transport:1},
      adventure:{Nature:5,Attraction:5,Culture:2,Food:2,"Free time":2,Stay:1,Transport:1},
      culture:{Culture:5,Food:5,Attraction:4,Nature:2,"Free time":2,Stay:1,Transport:1},
      family:{Attraction:5,Nature:4,Food:4,Culture:3,"Free time":3,Stay:2,Transport:1},
      budget:{Nature:4,"Free time":4,Culture:4,Food:3,Attraction:2,Stay:1,Transport:1}
    };
    const weights=preferences[trip.travelStyle]||preferences.balanced;
    const party=trip.travelParty||"mixed";
    const interests=Array.isArray(trip.interests)?trip.interests:[];
    const pace={
      kids:{maxStops:4,maxMinutes:420},
      parents:{maxStops:4,maxMinutes:390},
      multigen:{maxStops:4,maxMinutes:390},
      couple:{maxStops:4,maxMinutes:480},
      friends:{maxStops:4,maxMinutes:480},
      solo:{maxStops:4,maxMinutes:480},
      mixed:{maxStops:4,maxMinutes:480}
    }[party]||{maxStops:3,maxMinutes:480};
    const textOf=place=>(String(place[0]||"")+" "+String(place[1]||"")).toLowerCase();
    const has=(text,words)=>words.some(word=>text.includes(word));
    function fitScore(place){
      const text=textOf(place),category=place[2]||"";
      let score=weights[category]||1;
      if(interests.includes("foodie")){if(category==="Food")score+=6;if(has(text,["market","street food","cafe","café","restaurant","local lunch","food"]))score+=2;}
      if(interests.includes("trekking")){if(has(text,["trek","hike","trail","ridge","mountain walk","nature walk"]))score+=7;else if(category==="Nature")score+=1;}
      if(interests.includes("culture")){if(category==="Culture")score+=6;if(has(text,["heritage","museum","temple","palace","fort","historic"]))score+=2;}
      if(interests.includes("nature")){if(category==="Nature")score+=6;if(has(text,["lake","waterfall","garden","viewpoint","scenic","river","forest"]))score+=2;}
      if(interests.includes("wildlife")&&has(text,["wildlife","zoo","safari","bird","sanctuary","elephant","tiger","marine"]))score+=8;
      if(interests.includes("shopping")&&has(text,["market","shopping","bazaar","craft","shop","mall"]))score+=7;
      if(interests.includes("photography")&&has(text,["viewpoint","sunset","scenic","landscape","waterfront","panorama","colourful","colorful"]))score+=5;
      if(interests.includes("beaches")&&has(text,["beach","coast","sea","shore","lagoon","island"]))score+=8;
      const strenuous=has(text,["strenuous","steep climb","technical climb","extreme trek","high-altitude expedition"]);
      if(party==="kids"){
        if(category==="Attraction"||category==="Food")score+=2;
        if(has(text,["zoo","aquarium","park","garden","easy walk","boat ride","beach","interactive"]))score+=4;
        if(strenuous)score-=12;
      }else if(party==="parents"||party==="multigen"){
        if(category==="Culture"||category==="Food")score+=3;
        if(has(text,["heritage","museum","garden","viewpoint","easy walk","ferry","café","cafe"]))score+=4;
        if(has(text,["trek","steep","climb","rafting","extreme","strenuous"]))score-=8;
      }else if(party==="couple"){
        if(category==="Food"||category==="Nature")score+=3;
        if(has(text,["sunset","scenic","waterfront","viewpoint","café","cafe","garden","heritage walk"]))score+=4;
      }else if(party==="friends"){
        if(category==="Nature"||category==="Attraction"||category==="Food")score+=2;
      }else if(party==="solo"){
        if(category==="Culture"||category==="Food"||category==="Nature")score+=2;
      }
      return score;
    }
    let remainingBudget=Math.max(0,Number(state.activityBudgetPerPerson ?? trip.budget)||0);
    state.budgetLimitedDays=0;
    const rank=(a,b)=>{
      const priceA=Math.max(0,Number(a[4])||0),priceB=Math.max(0,Number(b[4])||0);
      if(trip.travelStyle==="budget"&&priceA!==priceB)return priceA-priceB;
      const fit=(fitScore(b)-fitScore(a))+(surprise?(Math.random()-.5)*3:0);
      if(Math.abs(fit)>.1)return fit;
      return priceA-priceB||String(a[3]||"").localeCompare(String(b[3]||""));
    };
    let dayGroups=Array.from({length:count},()=>places);
    let dayCenters=Array.from({length:count},()=>null);
    const distanceKm=(a,b)=>{const rad=n=>n*Math.PI/180,R=6371,dLat=rad(b[0]-a[0]),dLon=rad(b[1]-a[1]),x=Math.sin(dLat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x));};
    {
      const located=places.filter(p=>Number.isFinite(Number(p[5]))&&Number.isFinite(Number(p[6])));
      if(located.length){
      const seeds=[located[0]];
      while(seeds.length<Math.min(count,located.length)){
        const next=located.filter(p=>!seeds.includes(p)).map(p=>({p,d:Math.min(...seeds.map(seed=>distanceKm([p[5],p[6]],[seed[5],seed[6]])))})).sort((a,b)=>b.d-a.d)[0];
        if(!next)break;seeds.push(next.p);
      }
      dayCenters=seeds.map(p=>[Number(p[5]),Number(p[6])]);
      while(dayCenters.length<count)dayCenters.push(dayCenters[dayCenters.length-1]||null);
      let groups=[];
      for(let pass=0;pass<8;pass++){
        groups=Array.from({length:count},()=>[]);
        located.forEach(place=>{
          let best=0,bestDistance=Infinity;
          dayCenters.forEach((centre,index)=>{if(!centre)return;const d=distanceKm([place[5],place[6]],centre);if(d<bestDistance){bestDistance=d;best=index;}});
          groups[best].push(place);
        });
        dayCenters=groups.map((group,index)=>group.length?[group.reduce((sum,p)=>sum+Number(p[5]),0)/group.length,group.reduce((sum,p)=>sum+Number(p[6]),0)/group.length]:dayCenters[index]);
      }
      // Keep the full pool available to every date; each date's geographic centre
      // ranks its nearest remaining places, while round-robin filling balances workload.
      }
    }
    const usedPlaces=new Set(),dayMinutes=Array(count).fill(0),daySpend=Array(count).fill(0);
    const totalActivityBudget=remainingBudget;
    const canonicalOrigin=normalisePlaceInput(trip.origin),canonicalDestination=normalisePlaceInput(trip.destination);
    const travelDay=Boolean(canonicalOrigin&&canonicalOrigin.trim().toLowerCase()!==canonicalDestination.trim().toLowerCase());
    const dayCapacity=index=>count===1?0:(index===0||index===count-1?210:pace.maxMinutes);
    let added=true;
    while(added){
      added=false;
      for(let dayIndex=0;dayIndex<count;dayIndex++){
        const day=days[dayIndex];
        if(day.activities.length>=pace.maxStops)continue;
        const candidates=dayGroups[dayIndex].filter(candidate=>!usedPlaces.has(candidate)).sort((a,b)=>{
          const preference=rank(a,b),centre=dayCenters[dayIndex];
          if(!centre||!Number.isFinite(Number(a[5]))||!Number.isFinite(Number(a[6]))||!Number.isFinite(Number(b[5]))||!Number.isFinite(Number(b[6])))return preference;
          return preference+(distanceKm([a[5],a[6]],centre)-distanceKm([b[5],b[6]],centre))*1.2;
        });
        const dailyBudgetTarget=totalActivityBudget/Math.max(1,count);
        const place=candidates.find(candidate=>{
          if(usedPlaces.has(candidate))return false;
          const duration=dayTools.defaultFor(candidate[2]),cost=Math.max(0,Number(candidate[4])||0);
          if(dayMinutes[dayIndex]+duration>dayCapacity(dayIndex)||cost>remainingBudget)return false;
          return daySpend[dayIndex]+cost<=dailyBudgetTarget||day.activities.length===0;
        });
        if(!place)continue;
        const duration=dayTools.defaultFor(place[2]),cost=Math.max(0,Number(place[4])||0);
        day.activities.push(makeActivity(place,dayIndex));
        usedPlaces.add(place);dayMinutes[dayIndex]+=duration;daySpend[dayIndex]+=cost;
        remainingBudget=Math.max(0,remainingBudget-cost);added=true;
      }
    }
    const gatewayDirectory={
      goa:{code:"GOI",name:"Goa airport",mode:"flight"},
      kerala:{code:"COK",name:"Cochin International Airport",mode:"flight"},
      kochi:{code:"COK",name:"Cochin International Airport",mode:"flight"},
      thiruvananthapuram:{code:"TRV",name:"Thiruvananthapuram International Airport",mode:"flight"},
      kozhikode:{code:"CCJ",name:"Calicut International Airport",mode:"flight"},
      gurugram:{code:"DEL",name:"Delhi airport",mode:"surface",minutes:60},
      ooty:{code:"CJB",name:"Coimbatore airport",mode:"surface",minutes:180},
      alappuzha:{code:"COK",name:"Cochin International Airport",mode:"surface",minutes:150},
      pondicherry:{code:"MAA",name:"Chennai International Airport",mode:"surface",minutes:180,detail:"Puducherry has no regular commercial airport. Chennai International Airport (MAA) is the nearest major air gateway; allow about 3h onward by road, depending on traffic."},
      puducherry:{code:"MAA",name:"Chennai International Airport",mode:"surface",minutes:180,detail:"Puducherry has no regular commercial airport. Chennai International Airport (MAA) is the nearest major air gateway; allow about 3h onward by road, depending on traffic."},
      mysuru:{code:"BLR",name:"Bengaluru airport",mode:"surface",minutes:210},
      mysore:{code:"BLR",name:"Bengaluru airport",mode:"surface",minutes:210},
      rishikesh:{code:"DED",name:"Dehradun airport",mode:"surface",minutes:60},
      darjeeling:{code:"IXB",name:"Bagdogra airport",mode:"surface",minutes:210},
      agatti:{code:"AGX",name:"Agatti airport",mode:"flight"},
      "agatti island":{code:"AGX",name:"Agatti airport",mode:"flight"},
      jaipur:{code:"JAI",name:"Jaipur airport",mode:"flight"},
      varanasi:{code:"VNS",name:"Varanasi airport",mode:"flight"},
      udaipur:{code:"UDR",name:"Udaipur airport",mode:"flight"},
      bengaluru:{code:"BLR",name:"Bengaluru airport",mode:"flight"},
      mumbai:{code:"BOM",name:"Mumbai airport",mode:"flight"},
      delhi:{code:"DEL",name:"Delhi airport",mode:"flight"},
      agra:{code:"DEL",name:"Delhi airport",mode:"surface",minutes:210},
      jodhpur:{code:"JDH",name:"Jodhpur airport",mode:"flight"},
      jaisalmer:{code:"JSA",name:"Jaisalmer airport",mode:"flight"},
      amritsar:{code:"ATQ",name:"Amritsar airport",mode:"flight"},
      shimla:{code:"IXC",name:"Chandigarh airport",mode:"surface",minutes:240},
      manali:{code:"KUU",name:"Bhuntar airport",mode:"surface",minutes:120},
      srinagar:{code:"SXR",name:"Srinagar airport",mode:"flight"},
      leh:{code:"IXL",name:"Leh airport",mode:"flight"},
      kolkata:{code:"CCU",name:"Kolkata airport",mode:"flight"},
      gangtok:{code:"IXB",name:"Bagdogra airport",mode:"surface",minutes:240},
      hyderabad:{code:"HYD",name:"Hyderabad airport",mode:"flight"},
      chennai:{code:"MAA",name:"Chennai airport",mode:"flight"},
      bali:{code:"DPS",name:"Bali airport",mode:"flight"},
      singapore:{code:"SIN",name:"Singapore Changi Airport",mode:"flight"},
      bangkok:{code:"BKK",name:"Bangkok airport",mode:"flight"},
      "kuala lumpur":{code:"KUL",name:"Kuala Lumpur airport",mode:"flight"},
      dubai:{code:"DXB",name:"Dubai airport",mode:"flight"},
      kyoto:{code:"KIX",name:"Kansai airport",mode:"surface",minutes:120},
      tokyo:{code:"HND",name:"Haneda airport",mode:"flight"},
      seoul:{code:"ICN",name:"Incheon airport",mode:"flight"},
      "hong kong":{code:"HKG",name:"Hong Kong airport",mode:"flight"},
      "new york city":{code:"JFK",name:"New York airport",mode:"flight"},
      london:{code:"LHR",name:"Heathrow airport",mode:"flight"},
      barcelona:{code:"BCN",name:"Barcelona airport",mode:"flight"},
      amsterdam:{code:"AMS",name:"Amsterdam Schiphol",mode:"flight"},
      prague:{code:"PRG",name:"Prague airport",mode:"flight"},
      vienna:{code:"VIE",name:"Vienna airport",mode:"flight"},
      "san francisco":{code:"SFO",name:"San Francisco airport",mode:"flight"},
      "los angeles":{code:"LAX",name:"Los Angeles airport",mode:"flight"},
      sydney:{code:"SYD",name:"Sydney airport",mode:"flight"},
      paris:{code:"CDG",name:"Paris Charles de Gaulle",mode:"flight"},
      rome:{code:"FCO",name:"Rome Fiumicino",mode:"flight"},
      istanbul:{code:"IST",name:"Istanbul airport",mode:"flight"},
      cairo:{code:"CAI",name:"Cairo airport",mode:"flight"},
      "cape town":{code:"CPT",name:"Cape Town airport",mode:"flight"},
      interlaken:{code:"ZRH",name:"Zurich airport",mode:"surface",minutes:150},
      inverness:{code:"INV",name:"Inverness airport",mode:"flight"}
    };
    const destinationKey=normalisePlaceInput(trip.destination).trim().toLowerCase().replace(/\s+/g," ");
    const gateway=gatewayDirectory[destinationKey];
    const transferMinutes=gateway?(gateway.minutes||90):0;
    const makeTransfer=(name,note,time,minutes,dayIndex,direction="outbound")=>({
      id:uid(),name,note,category:"Transport",time,cost:0,costKnown:false,fixedBlock:true,
      durationMinutes:minutes,location:gateway.name,day:dayIndex,
      gatewayName:gateway.name,gatewayCode:gateway.code,gatewayMode:gateway.mode,
      originCity:trip.origin||"your starting city",destinationCity:trip.destination,
      transferDirection:direction
    });
    if(travelDay&&gateway){
      const transferNote=gateway.detail|| (gateway.mode==="surface"
        ?"Nearest practical airport: "+gateway.name+" ("+gateway.code+"). Indicative onward transfer about "+Math.round(transferMinutes/60)+"h; confirm the actual road/rail service and route."
        :"Airport access: "+gateway.name+" ("+gateway.code+"). Allow an indicative 90-minute local transfer; confirm your terminal, accommodation route and traffic.");
      days[0].activities.unshift(makeTransfer("Arrival: "+gateway.name+" → "+trip.destination,transferNote,"09:00",transferMinutes,0));
      const lastIndex=days.length-1;
      days[lastIndex].activities.push(makeTransfer("Pack, check out & return: "+trip.destination+" → "+gateway.name,transferNote,"14:00",transferMinutes,lastIndex,"return"));
    }
    days.forEach((day,index)=>{
      const arrival=day.activities.find(a=>String(a.name).startsWith("Arrival:"));
      const departure=day.activities.find(a=>String(a.name).startsWith("Pack, check out & return:"));
      const sightseeing=day.activities.filter(a=>a.category!=="Transport"&&!a.fixedBlock);
      let clock=index===0?14*60:9*60;
      let previous=null;
      sightseeing.forEach(activity=>{
        if(previous){
          const distance=geoDistance(previous,activity);
          clock+=Number.isFinite(distance)&&distance>18?45:25;
        }
          if(clock>=12*60&&clock<13*60+30)clock=13*60+30;
        if(clock>=16*60&&clock<16*60+20)clock=16*60+20;
        activity.time=String(Math.floor(clock/60)).padStart(2,"0")+":"+String(clock%60).padStart(2,"0");
        activity.day=index;clock+=activity.durationMinutes;previous=activity;
      });
      if(departure)departure.time="14:00";
      if(index===0){
        const relaxStart=arrival?Math.min(13*60,9*60+transferMinutes):9*60;
        day.activities.push({id:uid(),name:"Hotel check-in & relax",note:"Keep the first half of Day 1 free to reach your stay, settle in and relax. Sightseeing begins after 2 PM.",category:"Free time",time:String(Math.floor(relaxStart/60)).padStart(2,"0")+":"+String(relaxStart%60).padStart(2,"0"),durationMinutes:Math.max(60,14*60-relaxStart),cost:0,costKnown:false,day:index,fixedBlock:true});
      }
      if(index===count-1){
        if(!departure)day.activities.push({id:uid(),name:"Pack, check out & head back",note:"Keep the afternoon free after lunch from 2 PM for packing, checkout and your return journey.",category:"Free time",time:"14:00",durationMinutes:240,cost:0,costKnown:false,day:index,fixedBlock:true});
      }
      day.activities.sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
      const localBuffer=Math.max(0,sightseeing.length-1)*30;
      day.plannedMinutes=dayMinutes[index]+localBuffer+(arrival?arrival.durationMinutes:0)+(departure?departure.durationMinutes:0);
      day.planningNote=index===0&&count===1?"One-day trip: arrival and relaxation in the morning; return journey after 2 PM."
        :index===0?"Day 1 · Arrival, hotel check-in and relaxation until 2 PM; sightseeing only in the afternoon."
        :index===count-1?"Last day · Morning activities only; lunch, packing, checkout and return journey from 2 PM."
        :"Full sightseeing day · Morning and afternoon activities with a lunch break.";
    });
    return days;
  }
  function toast(message){
    const el=$("toast");el.textContent=message;el.classList.add("show");
    clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove("show"),2600);
  }
  function save(silent=false){
    try{state.trip.updatedAt=new Date().toISOString();localStorage.setItem(STORE_KEY,JSON.stringify(state.trip));$("save-state").textContent="Saved in this browser";if(!silent)toast("Your trip is saved on this device.");}
    catch(error){$("save-state").textContent="Could not save";toast("Browser storage is unavailable. Export your trip to keep a copy.");}
  }
  function load(){
    try{
      const saved=JSON.parse(localStorage.getItem(STORE_KEY)||"null");
      if(saved&&saved.destination&&Array.isArray(saved.days)){
        const savedKey=tripKey(saved.destination);
        const oldStops=saved.days.flatMap(day=>day.activities||[]).map(a=>String(a.name||"")+" "+String(a.note||"")).join(" ").toLowerCase();
        const staleGoaPlan=savedKey!=="goa"&&/fort aguada|fontainhas|panjim|vagator|goan thali/.test(oldStops);
        if(staleGoaPlan){saved.days=buildDays(saved);saved.ideas=[];saved.expenses=[];}
        if(!supportedCurrencies.includes(saved.currency))saved.currency="INR";
        if(!["mixed","couple","kids","parents","multigen","friends","solo"].includes(saved.travelParty))saved.travelParty="mixed";
        if(!Array.isArray(saved.interests))saved.interests=[];
        if(!Number.isFinite(Number(saved.budget))||Number(saved.budget)<=0)saved.budget=25000;
        if(!Number.isFinite(Number(saved.budgetMin))||Number(saved.budgetMin)<=0)saved.budgetMin=Math.min(10000,Number(saved.budget));
        if(Number(saved.budgetMin)>Number(saved.budget))saved.budgetMin=Number(saved.budget);
        saved.selectedComponents={flight:true,hotel:true,activities:true};
        if(!dictionaries[saved.language])saved.language="en";
        if(!Array.isArray(saved.ideas))saved.ideas=[];
         if(!Array.isArray(saved.expenses))saved.expenses=[];saved.childAges=normaliseChildAges(saved.childAges);saved.adults=Math.max(1,Math.min(999,Math.round(Number(saved.adults)||Math.max(1,(Number(saved.travellers)||2)-saved.childAges.length))));saved.travellers=saved.adults+saved.childAges.length;
        if(!saved.travelDetails||typeof saved.travelDetails!=="object")saved.travelDetails={flight:{},hotel:{}};
        if(!saved.travelDetails.flight)saved.travelDetails.flight={};if(!saved.travelDetails.hotel)saved.travelDetails.hotel={};
        return dayTools.normalise(saved);
      }
    }catch(error){}
    const trip=defaultTrip();trip.travelDetails={flight:{},hotel:{}};trip.days=buildDays(trip);return dayTools.normalise(trip);
  }
  function setFormFromTrip(){
    const t=state.trip;t.destination=normalisePlaceInput(t.destination);t.origin=normalisePlaceInput(t.origin);if(!t.budgetTier)t.budgetTier="economy";
    $("destination").value=t.destination;$("origin").value=t.origin;$("start-date").value=t.startDate;$("end-date").value=t.endDate;
    if($("budget-tier"))$("budget-tier").value=t.budgetTier;
    renderPartyPicker(t.adults||Math.max(1,(Number(t.travellers)||2)-(t.childAges||[]).length),t.childAges||[]);$("travel-style").value=t.travelStyle;$("travel-party").value=t.travelParty||"mixed";$("travel-vibe-preset").value=travelVibePreset(t.travelParty||"mixed",t.travelStyle||"balanced");const selectedInterests=new Set(Array.isArray(t.interests)?t.interests:[]);document.querySelectorAll('input[name="trip-interest"]').forEach(input=>{input.checked=selectedInterests.has(input.value);});
    $("budget-min").value=Math.round(fromINR(t.budgetMin||0));
    $("budget-max").value=Math.round(fromINR(t.budget));
    if($("budget-tier"))$("budget-tier").value=t.budgetTier||"economy";
    t.selectedComponents={flight:true,hotel:true,activities:true};
    if($("currency-select"))$("currency-select").value=t.currency||"INR";
    if($("language-select"))$("language-select").value=t.language||"en";
    syncCurrencyLabels();
  }
  function travelVibePreset(party,style){
    const key=String(party||"mixed")+"-"+String(style||"balanced");
    const preset=$("travel-vibe-preset");
    if(preset&&!Array.from(preset.options).some(option=>option.value===key)){
      const partyLabels={mixed:"A mix of everyone",parents:"With parents",kids:"With kids",multigen:"Parents + kids",couple:"Couple-friendly",friends:"Friends & groups",solo:"Solo"};
      const styleLabels={balanced:"a bit of everything",relaxed:"slow & relaxed",adventure:"adventure",culture:"culture & food",family:"family-friendly",budget:"budget-conscious"};
      const option=document.createElement("option");
      option.value=key;
      option.textContent=(partyLabels[party]||partyLabels.mixed)+" · "+(styleLabels[style]||styleLabels.balanced);
      preset.append(option);
    }
    return key;
  }
  function updateTripFromForm(){
    const start=$("start-date").value,end=$("end-date").value;
    if(!start||!end||end<start){toast("Please choose a valid trip date range.");return false;}if(start<iso(today)){toast("That start date has already passed. Choose a future start date to estimate this trip.");$("start-date").focus();return false;}
    const budgetTier=$("budget-tier")?.value||state.trip.budgetTier||"economy";
    const next={destination:normalisePlaceInput($("destination").value),origin:normalisePlaceInput($("origin").value),startDate:start,endDate:end,travellers:Number($("travellers").value),adults:Number($("adults").value),childAges:normaliseChildAges(($("child-ages").value||"").split(",").filter(value=>value!=="")),travelStyle:$("travel-style").value,travelParty:$("travel-party").value,interests:Array.from(document.querySelectorAll('input[name="trip-interest"]:checked')).map(input=>input.value),budgetTier,budgetMin:0,budget:0,selectedComponents:{flight:true,hotel:true,activities:true},currency:state.trip.currency||"INR",language:state.trip.language||"en",days:state.trip.days,ideas:state.trip.ideas||[],expenses:state.trip.expenses||[],updatedAt:null};
    applyBudgetTier(next);$("budget-min").value=Math.round(fromINR(next.budgetMin));$("budget-max").value=Math.round(fromINR(next.budget));
    if(!next.destination){toast("Add a destination to build your trip.");return false;}
    next.travellers=next.adults+next.childAges.length;const oldCount=state.trip.days.length,newCount=Math.min(14,Math.round((new Date(end+"T12:00:00")-new Date(start+"T12:00:00"))/86400000)+1);
    const destinationChanged=next.destination.toLowerCase()!==String(state.trip.destination||"").toLowerCase();
    if(destinationChanged||oldCount!==newCount||state.trip.startDate!==start||state.trip.endDate!==end){
      next.generation=null;next.aiSummary="";next.aiStatusNote="";next.aiRecommendations=[];next.travelAccess=null;next.aiBudgetNotes="";
      next.days=buildDays(next);
      next.ideas=destinationChanged?[]:(state.trip.ideas||[]);
      if(destinationChanged)next.expenses=[];
    }
    next.travelDetails=state.trip.travelDetails||{flight:{},hotel:{}};state.trip=next;return true;
  }
  function fmtDate(date){return new Intl.DateTimeFormat(localeByLanguage[state.trip?.language||"en"]||"en-IN",{weekday:"short",day:"numeric",month:"short"}).format(new Date(date+"T12:00:00"));}
  function styleLabel(value){return t(({balanced:"balancedStyle",relaxed:"relaxedStyle",adventure:"adventureStyle",culture:"cultureStyle",family:"familyStyle",budget:"budgetStyle"})[value]||"balancedStyle");}
  function allActivities(){return state.trip.days.flatMap((day,index)=>day.activities.map(a=>({...a,day:index}))).concat((state.trip.ideas||[]).map(a=>({...a,day:-1})));}
  function geoDistance(a,b){
    if(!a||!b||!Number.isFinite(Number(a.lat))||!Number.isFinite(Number(a.lon))||!Number.isFinite(Number(b.lat))||!Number.isFinite(Number(b.lon)))return Infinity;
    const rad=n=>n*Math.PI/180,R=6371,dLat=rad(Number(b.lat)-Number(a.lat)),dLon=rad(Number(b.lon)-Number(a.lon)),x=Math.sin(dLat/2)**2+Math.cos(rad(Number(a.lat)))*Math.cos(rad(Number(b.lat)))*Math.sin(dLon/2)**2;
    return 2*R*Math.asin(Math.sqrt(x));
  }
  function dayMatchForPlace(place,dayIndex){
    if(!place||!Number.isFinite(Number(place[5]))||!Number.isFinite(Number(place[6])))return null;
    const day=state.trip.days[dayIndex];if(!day)return null;
    const candidate={lat:Number(place[5]),lon:Number(place[6]),durationMinutes:dayTools.defaultFor(place[2])};
    const stops=day.activities.filter(a=>Number.isFinite(Number(a.lat))&&Number.isFinite(Number(a.lon)));
    if(!stops.length||dayTools.total(day)+candidate.durationMinutes>480)return null;
    const nearest=Math.min(...stops.map(stop=>geoDistance(candidate,stop)));
    if(nearest>30)return null;
    return {index:dayIndex,distance:nearest,score:nearest+(dayTools.total(day)/480)*2};
  }
  function bestDayForPlace(place){
    return state.trip.days.map((day,index)=>dayMatchForPlace(place,index)).filter(Boolean).sort((a,b)=>a.score-b.score)[0]||null;
  }
  function suggestionsForDay(dayIndex,limit=3,assignedNames=new Set()){
    const places=libraryPlaces(),day=state.trip.days[dayIndex];if(!day)return [];
    const alreadySuggested=new Set((state.trip.ideas||[]).map(item=>String(item.name||"").toLowerCase()));
    return places.map((place,index)=>({place,index,match:dayMatchForPlace(place,dayIndex)}))
      .filter(item=>item.match&&!isInItinerary(item.place[0])&&!alreadySuggested.has(String(item.place[0]).toLowerCase())&&!assignedNames.has(String(item.place[0]).toLowerCase()))
      .sort((a,b)=>a.match.score-b.match.score)
      .slice(0,limit);
  }
  const travellerTagLabels={kids:"Kids",parents:"Parents",couple:"Couples",friends:"Friends",solo:"Solo"};
  function travellerTagsForActivity(activity){
    const text=(String(activity.name||"")+" "+String(activity.note||"")).toLowerCase();
    const category=String(activity.category||"").toLowerCase();
    const has=words=>words.some(word=>text.includes(word));
    const strenuous=has(["strenuous","steep climb","technical climb","extreme trek","high-altitude","rafting","challenging hike"]);
    const tags=[];
    if(!strenuous&&(category==="attraction"||((category==="food")&&has(["market","cafe","café","restaurant","lunch","food"]))||(category==="nature"&&has(["garden","park","beach","lagoon","easy walk","ferry","boat","waterfront","sunset","lake"]))))tags.push("kids");
    if(!strenuous&&((category==="culture"||category==="food")||has(["heritage","museum","garden","viewpoint","easy walk","ferry","cafe","café","market","temple","palace","waterfront"])))tags.push("parents");
    if(category==="food"||category==="nature"||has(["sunset","scenic","waterfront","viewpoint","cafe","café","garden","heritage walk","beach","romantic"]))tags.push("couple");
    if(category==="attraction"||has(["adventure","watersport","water sport","boat","kayak","trek","hike","market","festival","beach","wildlife","safari"]))tags.push("friends");
    if(category==="culture"||category==="food"||has(["walk","museum","market","bookshop","temple","gallery","cafe","café","heritage","garden"]))tags.push("solo");
    return tags.length?tags:["kids","parents","couple","friends","solo"];
  }
  function renderActivity(activity,idea=false){
    const card=document.createElement("article");card.className=idea?"idea-card":(activity.fixedBlock?"activity-card fixed-time-block":"activity-card");card.dataset.id=activity.id;card.dataset.idea=String(idea);card.draggable=!activity.fixedBlock;card.setAttribute("aria-grabbed","false");
    const time=document.createElement("span");time.className="activity-time";time.textContent=activity.time||"Anytime";
    const info=document.createElement("div");info.className="activity-info";
    const title=document.createElement("strong");title.textContent=activity.fixedBlock?(activity.transferDirection==="return"?"Return journey":"Arrival"):activity.name;
    const note=document.createElement("p");note.textContent=activity.fixedBlock
      ?(activity.transferDirection==="return"
        ?"Allow time to travel from "+(activity.destinationCity||"your destination")+" to "+(activity.gatewayName||activity.location||"your departure point")+" before continuing to "+(activity.originCity||"your starting city")+"."
        :(activity.gatewayMode==="surface"
          ?"Flying into "+(activity.gatewayName||activity.location||"the nearest airport")+"? Continue by road to "+(activity.destinationCity||"your destination")+"."
          :"Arrive at "+(activity.gatewayName||activity.location||"the airport")+", then take a local transfer to your stay in "+(activity.destinationCity||"your destination")+"."))
      :(activity.note||activity.category||"Added to your trip");
    info.append(title,note);
    const meta=document.createElement("div");meta.className="activity-meta";
    const category=document.createElement("span");category.className="category-pill";category.textContent=t((activity.category||"Activity").toLowerCase())||activity.category||"Activity";
    const duration=document.createElement("span");duration.className="activity-duration";duration.textContent=dayTools.format(activity.durationMinutes);
    meta.append(category,duration);
    if(["easy","moderate","challenging"].includes(activity.familyFit)){
      const family=document.createElement("span");family.className="family-fit-pill family-fit-"+activity.familyFit;
      family.textContent="Family · "+({easy:"Easy",moderate:"Moderate",challenging:"Challenging"}[activity.familyFit]);
      meta.append(family);
    }
    if(idea){
      const suggestedDay=Number.isInteger(activity.suggestedDay)&&activity.suggestedDay>=0&&activity.suggestedDay<state.trip.days.length?activity.suggestedDay:null;
      const match=bestDayForPlace([activity.name,activity.note,activity.category,activity.time,activity.cost,activity.lat,activity.lon]);
      const dayPicker=document.createElement("select");dayPicker.className="idea-day-picker";dayPicker.setAttribute("aria-label","Choose which day to add "+activity.name);
      state.trip.days.forEach((day,index)=>{const option=document.createElement("option");option.value=String(index);option.textContent=t("day")+" "+(index+1)+" · "+fmtDate(day.date);dayPicker.append(option);});
      dayPicker.value=String(suggestedDay!==null?suggestedDay:(match?match.index:0));
      const add=document.createElement("button");add.type="button";add.className="idea-add";add.textContent=t("addToDay")+" · "+t("day");
      add.addEventListener("click",()=>moveIdeaToDay(activity.id,Number(dayPicker.value)));
      meta.append(dayPicker,add);
      card.append(time,info,meta);return card;
    }
    if(activity.fixedBlock){
      card.classList.add("compact-transfer-card");
      const protectedLabel=document.createElement("span");protectedLabel.className="fixed-time-label";protectedLabel.textContent=activity.transferDirection==="return"?"PROTECTED TIME · CHECK-OUT & RETURN":"PROTECTED TIME · ARRIVAL & REST";info.append(protectedLabel);
      const details=document.createElement("details");details.className="transfer-details";
      const summary=document.createElement("summary");summary.textContent="Ways to reach "+(activity.destinationCity||"the city")+" · travel options";
      const detailText=document.createElement("p");
      const isReturn=activity.transferDirection==="return";
      const originCity=activity.originCity||"your starting city";
      const destinationCity=activity.destinationCity||"your destination";
      const gatewayName=activity.gatewayName||activity.location||"the nearest airport";
      const gatewayCode=activity.gatewayCode?" ("+activity.gatewayCode+")":"";
      const onward=Number(activity.durationMinutes)>0?" Allow about "+dayTools.format(activity.durationMinutes)+" for the airport-to-city leg, depending on traffic.":" Arrange a local transfer from the airport to your stay.";
      const options=[
        {title:"Flight",copy:activity.gatewayMode==="surface"
          ?(isReturn?"Travel by road from "+destinationCity+" to "+gatewayName+gatewayCode+", then fly onwards to "+originCity+".":"Fly from "+originCity+" to "+gatewayName+gatewayCode+", then continue by road to "+destinationCity+"."+onward)
          :"Fly into "+gatewayName+gatewayCode+", then take a taxi, cab or airport bus to your accommodation. Check whether a direct flight operates from your city."},
        {title:"Car",copy:"Travel by road "+(isReturn?"from "+destinationCity+" towards "+originCity:"from "+originCity+" to "+destinationCity)+". A private car or hired cab offers flexible stops; check the route and traffic."},
        {title:"Bus",copy:"Check intercity bus services "+(isReturn?"for the return journey":"from "+originCity+" to "+destinationCity)+". Boarding points, operators and journey times vary by date."},
        {title:"Train",copy:"Look for trains "+(isReturn?"back towards "+originCity:"to "+destinationCity+" or its nearest major railway station")+". A taxi or local bus may be needed for the last leg."}
      ];
      options.forEach(option=>{
        const item=document.createElement("div");item.className="transfer-option";
        const heading=document.createElement("strong");heading.textContent=option.title;
        const copy=document.createElement("span");copy.textContent=option.copy;
        item.append(heading,copy);details.append(item);
      });
      const local=document.createElement("div");local.className="transfer-local";
      const localHeading=document.createElement("strong");localHeading.textContent="Getting around in "+destinationCity;
      const localCopy=document.createElement("span");localCopy.textContent="For local trips, look for city buses, auto-rickshaws, metered or app-based cabs, and walking routes where practical. Availability varies by city and area.";
      local.append(localHeading,localCopy);details.append(local);
      const note=document.createElement("p");note.className="transfer-caveat";note.textContent=(activity.note||"")+" Transport options are guidance only, not live availability or fares. Check current schedules, routes and bookings before travelling.";
      details.append(note);info.append(details);
      const compactMeta=document.createElement("div");compactMeta.className="transfer-compact-meta";
      const transferDuration=document.createElement("span");transferDuration.className="activity-duration";
      transferDuration.textContent=activity.gatewayMode==="surface"?"~"+dayTools.format(activity.durationMinutes)+" onward": "Airport access";
      compactMeta.append(transferDuration);card.append(time,info,compactMeta);return card;
    }
    const edit=document.createElement("button");edit.type="button";edit.className="activity-edit";edit.textContent=t("edit");edit.addEventListener("click",()=>openEditDialog(activity));
    const remove=document.createElement("button");remove.type="button";remove.className="activity-remove";remove.textContent="↧";remove.title="Move to suggestions";remove.setAttribute("aria-label","Move "+activity.name+" to suggestions");remove.addEventListener("click",()=>removeActivity(activity.id));
    meta.append(edit,remove);card.append(time,info,meta);return card;
  }
  function updateDayOptions(select,selected=0){
    select.replaceChildren();
    state.trip.days.forEach((day,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=t("day")+" "+(i+1)+" · "+fmtDate(day.date);select.append(o);});
    select.value=String(Math.max(0,Math.min(state.trip.days.length-1,selected)));
  }
  function sponsoredForDay(day){
    const activities=day.activities||[];
    const stops=activities.map((activity,index)=>({activity,index})).filter(({activity})=>
      Number.isFinite(Number(activity.lat))&&Number.isFinite(Number(activity.lon)));
    if(!stops.length)return [];
    const source=String(state.trip.origin||"").trim().toLowerCase();
    const destination=String(state.trip.destination||"").trim().toLowerCase();
    // Sponsored placements are scoped to an explicitly approved route pair.
    // No wildcard or destination-only matching: unrelated route combinations
    // must never inherit a sponsor listing.
    return sponsoredPartners.filter(partner=>{
      if(partner.active!==true||!partner.name)return false;
      if(!String(partner.sponsorSource||"").trim()||!String(partner.sponsorDestination||"").trim())return false;
      if(String(partner.sponsorSource).trim().toLowerCase()!==source)return false;
      if(String(partner.sponsorDestination).trim().toLowerCase()!==destination)return false;
      if(!Number.isFinite(Number(partner.lat))||!Number.isFinite(Number(partner.lon)))return false;
      return true;
    }).map(partner=>{
      const nearest=stops.map(({activity,index})=>({
        index,distance:geoDistance({lat:Number(partner.lat),lon:Number(partner.lon)},activity)
      })).sort((a,b)=>a.distance-b.distance)[0];
      return {partner,distance:nearest.distance,activityIndex:nearest.index};
    }).filter(item=>item.distance<=25).sort((a,b)=>a.distance-b.distance).slice(0,2);
  }
  function renderSponsoredPartnerCard({partner,distance}){
    const card=document.createElement("article");card.className="sponsored-partner-card sponsored-inline-card";
    const attribution=document.createElement("span");attribution.className="sponsored-attribution";
    attribution.textContent="Sponsored by "+String(partner.sponsorDomain||"example.com");
    const top=document.createElement("div");top.className="sponsored-partner-top";
    const name=document.createElement("strong");name.textContent=partner.name;
    const badge=document.createElement("span");badge.className="sponsored-label";badge.textContent="Sponsored";
    top.append(name,badge);
    const description=document.createElement("p");description.textContent=partner.description||partner.category||"A local business near your planned route.";
    const meta=document.createElement("span");meta.className="sponsored-partner-meta";
    meta.textContent=[partner.area,Math.round(distance)+" km from this stop",partner.category].filter(Boolean).join(" · ");
    card.append(attribution,top,description,meta);
    if(partner.offer){const offer=document.createElement("p");offer.className="sponsored-partner-offer";offer.textContent=partner.offer;card.append(offer);}
    const target=String(partner.website||"");
    if(/^https:\/\//i.test(target)){
      const link=document.createElement("a");link.href=target;link.target="_blank";link.rel="noopener noreferrer";link.className="sponsored-partner-link";link.textContent="Visit partner ↗";card.append(link);
    }else if(partner.whatsapp){
      const phone=String(partner.whatsapp).replace(/[^0-9]/g,"");
      if(phone){const link=document.createElement("a");link.href="https://wa.me/"+phone;link.target="_blank";link.rel="noopener noreferrer";link.className="sponsored-partner-link";link.textContent="Contact partner ↗";card.append(link);}
    }
    return card;
  }
  function sponsoredPlacementsForDay(day){
    return sponsoredForDay(day).map(match=>({
      activityIndex:match.activityIndex,
      card:renderSponsoredPartnerCard(match)
    }));
  }
  async function loadSponsoredPartners(){
    try{
      const response=await fetch("partners.json",{cache:"no-cache"});
      if(!response.ok)throw new Error("Partner directory unavailable");
      const data=await response.json();
      sponsoredPartners=Array.isArray(data)?data:[];
      render();
    }catch(error){console.info("Sponsored partner directory is not available yet.");}
  }

  function renderDays(){
    state.pricingEstimate=buildBenchmarkEstimate(state.trip);
    const container=$("days-container");container.replaceChildren();
    if(Array.isArray(state.trip.routeNotes)&&state.trip.routeNotes.length){
      const routeNotice=document.createElement("p");routeNotice.className="day-planning-note route-planning-note";
      routeNotice.textContent=state.trip.routeNotes.join(" ");container.append(routeNotice);
    }
    state.trip.days.forEach((day,index)=>{
      const section=document.createElement("section");section.className="day-card day-tone-"+((index%5)+1);section.dataset.day=index;
      const head=document.createElement("div"),left=document.createElement("div"),title=document.createElement("strong"),date=document.createElement("small");
      head.className="day-heading";title.textContent=t("day")+" "+(index+1);date.textContent=fmtDate(day.date);left.append(title,date);
      const detail=document.createElement("div");detail.className="day-heading-detail";
      const count=document.createElement("span");count.className="day-count";
      const plannedCount=day.activities.filter(activity=>!activity.fixedBlock&&activity.category!=="Transport").length;
      count.textContent=plannedCount+" "+(plannedCount===1?t("stop"):t("stops"));
      const total=document.createElement("span");total.className="day-time-total";total.textContent=t("estimatedDayTime")+": "+dayTools.format(dayTools.total(day));detail.append(count,total);
      const controls=document.createElement("div");controls.className="day-heading-controls";
      const add=document.createElement("button");add.type="button";add.className="day-add-button";add.textContent=t("addToThisDay");add.addEventListener("click",()=>openDialog(index));controls.append(add);
      const change=document.createElement("button");change.type="button";change.className="day-change-button";change.textContent="↻ Change this day";change.addEventListener("click",()=>refreshDay(index));controls.append(change);
      const up=document.createElement("button");up.type="button";up.className="day-swap-button";up.textContent="↑";up.disabled=index===0;up.title=t("swapFullDay")+" with previous day";up.setAttribute("aria-label",up.title);up.addEventListener("click",()=>swapDayPlan(index,-1));controls.append(up);
      const down=document.createElement("button");down.type="button";down.className="day-swap-button";down.textContent="↓";down.disabled=index===state.trip.days.length-1;down.title=t("swapFullDay")+" with next day";down.setAttribute("aria-label",down.title);down.addEventListener("click",()=>swapDayPlan(index,1));controls.append(down);
      head.append(left,detail,controls);
      section.append(head);
      if(day.planningNote){
        const planningNote=document.createElement("p");
        planningNote.className="day-planning-note";
        planningNote.textContent=day.planningNote;
        section.append(planningNote);
      }
      const list=document.createElement("div");list.className="activity-list";list.dataset.day=index;
      const sponsoredPlacements=sponsoredPlacementsForDay(day);
      day.activities.forEach(activity=>{
        const activityIndex=day.activities.indexOf(activity);activity.day=index;list.append(renderActivity(activity));
        sponsoredPlacements.filter(item=>item.activityIndex===activityIndex).forEach(item=>list.append(item.card));
      });
      if(!day.activities.length){const empty=document.createElement("p");empty.className="day-drop-hint";empty.textContent="No activities planned for this day.";list.append(empty);}
      section.append(head);
      section.append(list);
      const routeCost=createDayTravelCost(day,index);if(routeCost)section.append(routeCost);
      container.append(section);
    });
    const tripTotal=createItineraryTravelCosts();if(tripTotal)container.append(tripTotal);
  }
  function renderIdeas(){
    const list=$("unscheduled-list");list.replaceChildren();
    (state.trip.ideas||[]).forEach(a=>list.append(renderActivity(a,true)));
    if(!(state.trip.ideas||[]).length){const p=document.createElement("p");p.className="empty-state";p.textContent=t("ideasNote");list.append(p);}
    $("idea-count").textContent=(state.trip.ideas||[]).length+" "+t("places");
  }
  function mergePlaceLibraries(primary,secondary){
    const result=[],seen=new Set();
    [primary,secondary].forEach(list=>(Array.isArray(list)?list:[]).forEach(place=>{
      if(!Array.isArray(place)||!String(place[0]||"").trim())return;
      const key=String(place[0]).toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      if(!key||seen.has(key))return;
      seen.add(key);result.push(place);
    }));
    return result;
  }
  function libraryPlaces(){
    const key=tripKey(state.trip.destination),normalized=String(state.trip.destination||"").trim().toLowerCase();
    let discovered=discoveredDestinations[normalized];
    if(!discovered){
      try{
        const cached=JSON.parse(localStorage.getItem("travlzi.osm.places.v2."+normalized)||"null");
        if(cached&&Array.isArray(cached.places)&&cached.places.length){discovered=cached;discoveredDestinations[normalized]=cached;}
      }catch(error){}
    }
    const curated=key?destinations[key].places:customPlaces(state.trip.destination);
    return mergePlaceLibraries(curated,discovered&&discovered.places);
  }
  function isInItinerary(name){
    return state.trip.days.some(day=>day.activities.some(a=>a.name.toLowerCase()===String(name).toLowerCase()));
  }
  function addLibraryActivity(index,dayIndex){
    const place=libraryPlaces()[index],day=state.trip.days[dayIndex];
    if(!place||!day||!Number.isInteger(dayIndex)||isInItinerary(place[0]))return;
    const hasPlaceCoords=Number.isFinite(Number(place[5]))&&Number.isFinite(Number(place[6]));
    const stops=day.activities.filter(a=>Number.isFinite(Number(a.lat))&&Number.isFinite(Number(a.lon)));
    let warning="";
    if(hasPlaceCoords&&stops.length){
      const nearest=Math.min(...stops.map(stop=>geoDistance({lat:Number(place[5]),lon:Number(place[6])},stop)));
      if(nearest>30)warning="This place is about "+Math.round(nearest)+" km from the nearest planned stop. Adding it may make this day difficult to travel. Add it anyway?";
    }else if(!hasPlaceCoords||!stops.length){
      warning="We can’t verify the distance from this day’s route because location coordinates are missing. Add it anyway?";
    }
    if(dayTools.total(day)+dayTools.defaultFor(place[2])>480){
      warning=(warning?warning+"\n\n":"")+"This day may exceed 8 hours of planned activities. Add it anyway?";
    }
    const activity=makeActivity(place,dayIndex);
    const placement=placementWarning(activity,dayIndex);
    if(placement&&!window.confirm(placement))return;
    day.activities.push(activity);rescheduleDay(dayIndex);
    render();save(true);toast(t("added")+": "+place[0]+" · day schedule updated");
  }
  function replaceLibraryActivity(index,dayIndex,activityId){
    const place=libraryPlaces()[index],day=state.trip.days[dayIndex];
    if(!place||!day||isInItinerary(place[0]))return;
    const activityIndex=day.activities.findIndex(activity=>activity.id===activityId);
    if(activityIndex<0){toast("Choose a stop in this day to replace.");return;}
    const previous=day.activities[activityIndex],replacement=makeActivity(place,dayIndex);
    replacement.time=previous.time||replacement.time;
    state.trip.ideas=state.trip.ideas||[];
    state.trip.ideas.push({...previous,day:-1,suggestedDay:dayIndex});
    day.activities.splice(activityIndex,1,replacement);rescheduleDay(dayIndex);
    render();save(true);toast("Replaced "+previous.name+" with "+replacement.name+". The old stop is in suggestions.");
  }
  function renderLibrary(){
    const host=$("activity-library-list");host.replaceChildren();
    const places=libraryPlaces(),query=$("library-search").value.trim().toLowerCase(),categoryFilter=$("library-category").value;
    $("library-destination").textContent=state.trip.destination;
    const candidates=places.map((place,index)=>({place,index}))
      .filter(({place})=>!isInItinerary(place[0])&&
        (categoryFilter==="all"||place[2]===categoryFilter)&&
        (!query||(place[0]+" "+place[1]+" "+place[2]).toLowerCase().includes(query)));
    const heading=document.createElement("h4");heading.className="library-day-title";
    heading.textContent="Explore more places";
    const intro=document.createElement("p");intro.className="library-intro-note";
    intro.textContent="Choose any available place and add it to whichever day suits your plans. We’ll flag a potentially impractical route before adding it.";
    const sourceNote=document.createElement("p");sourceNote.className="library-intro-note";
    sourceNote.append(document.createTextNode("Mapped place names and coordinates © "));
    const sourceLink=document.createElement("a");sourceLink.href="https://www.openstreetmap.org/copyright";sourceLink.target="_blank";sourceLink.rel="noopener noreferrer";sourceLink.textContent="OpenStreetMap contributors";
    sourceNote.append(sourceLink,document.createTextNode(". Confirm current opening hours, access and prices before visiting."));
    host.append(heading,intro,sourceNote);
    candidates.forEach(({place,index})=>{
      const item=document.createElement("article");item.className="library-item";
      const info=document.createElement("div");info.className="library-item-info";
      const title=document.createElement("strong");title.textContent=place[0];
      const note=document.createElement("p");note.textContent=place[1]||"A place to consider for your trip.";
      const meta=document.createElement("span");meta.className="library-item-meta";
      meta.textContent=(t(String(place[2]||"").toLowerCase())||place[2]||"Place")+" · "+(place[7]===false?"Check current price":(Number(place[4])>0?money(place[4]):"Free"))+" · "+dayTools.format(Number(place[8])||dayTools.defaultFor(place[2]));
      info.append(title,note,meta);
      const actions=document.createElement("div");actions.className="library-item-actions";
      const select=document.createElement("select");select.className="library-day-picker";select.setAttribute("aria-label","Choose a day for "+place[0]);
      updateDayOptions(select,0);
      const add=document.createElement("button");add.type="button";add.className="library-add-button";add.textContent="＋ Add to selected day";
      add.addEventListener("click",()=>addLibraryActivity(index,Number(select.value)));
      actions.append(select,add);item.append(info,actions);host.append(item);
    });
    $("library-count").textContent=candidates.length+" places to explore";
    if(!candidates.length){
      const empty=document.createElement("p");empty.className="empty-state";
      empty.textContent=tripKey(state.trip.destination)?"You’ve added all the places currently in our "+state.trip.destination+" guide, or none match this search. We’ll keep the guide quality-led rather than pad it with generic suggestions.":"We don’t have a curated activity library for this custom destination yet. You can still add a custom place to your trip.";
      host.append(empty);
    }
  }
  
  function renderStats(){
    const tTrip=state.trip,stops=tTrip.days.reduce((sum,d)=>sum+d.activities.filter(activity=>!activity.fixedBlock&&activity.category!=="Transport").length,0),days=tTrip.days.length;
    const budgetMinPerPerson=Number(tTrip.budgetMin)||0,budgetPerPerson=Number(tTrip.budget)||0,groupBudget=budgetPerPerson*(Number(tTrip.travellers)||1);
    syncComponentEstimate();
    renderTripCostEstimate();
    const scheduledActivities=tTrip.days.flatMap(day=>day.activities);
    const plannedPerPerson=scheduledActivities.reduce((sum,a)=>sum+(Number(a.cost)||0),0);
    const groupSpend=plannedPerPerson*(Number(tTrip.travellers)||1),remaining=budgetPerPerson-plannedPerPerson;
    $("trip-title").textContent=tTrip.destination+" getaway";
    const source=$("itinerary-source");
    if(source)source.textContent=tTrip.generation?.provider==="Amazon Bedrock"?"✦ AI-generated with Amazon Bedrock":(tTrip.aiStatusNote||"Built with Travlzi's destination data and planning engine · no AI required");
    const aiSummary=$("ai-plan-summary");
    if(aiSummary){aiSummary.textContent=tTrip.aiSummary||"";aiSummary.hidden=!tTrip.aiSummary;}
    const partyNames={mixed:"Everyone",parents:"With parents",kids:"With kids",multigen:"Parents + kids",couple:"Couple-friendly",friends:"Friends & groups",solo:"Solo"};
    const interestNames={foodie:"Foodie",trekking:"Trekking",culture:"Culture",nature:"Nature",wildlife:"Wildlife",shopping:"Shopping",photography:"Photography",beaches:"Beaches"};
    const preferenceSummary=[partyNames[tTrip.travelParty||"mixed"]||"Everyone",...(tTrip.interests||[]).map(value=>interestNames[value]||value)].join(" · ");
    const adultCount=Number(tTrip.adults)||Math.max(1,(Number(tTrip.travellers)||1)-(tTrip.childAges||[]).length),childAges=normaliseChildAges(tTrip.childAges),partySummary=adultCount+" adult"+(adultCount===1?"":"s")+(childAges.length?" · "+childAges.length+" child"+(childAges.length===1?"":"ren")+" ("+childAges.map(age=>age===0?"under 1":age).join(", ")+")":"");$("trip-subtitle").textContent=days+" "+(days===1?t("day"):t("daysUnit"))+" · "+partySummary+" · "+t("from")+" "+(tTrip.origin||"your city")+" · "+preferenceSummary;
    const budgetTierLabel=({economy:"Economy",premium:"Premium",luxury:"Luxury"})[tTrip.budgetTier||"economy"]||"Economy";
    $("stat-days").textContent=days+" "+(days===1?t("day"):t("daysUnit"));$("stat-stops").textContent=stops+" "+t("stops");$("stat-budget").textContent=budgetTierLabel+" · "+money(budgetPerPerson);$("stat-pace").textContent=styleLabel(tTrip.travelStyle);
    $("budget-total").textContent=money(groupBudget);
    $("budget-progress-text").textContent=money(groupSpend)+" / "+money(groupBudget);
    const budgetFit=$("budget-fit-status");
    if(budgetFit){
      const limitedDays=Number(state.budgetLimitedDays)||0;
      budgetFit.classList.remove("is-warning","is-good");
      if(plannedPerPerson>budgetPerPerson){
        budgetFit.classList.add("is-warning");
        budgetFit.textContent="This plan is above your "+budgetTierLabel+" planning allowance of "+money(budgetPerPerson)+" per person. Consider a higher comfort tier or lower-cost choices.";
      }else if(limitedDays>0){
        budgetFit.classList.add("is-warning");
        budgetFit.textContent="The "+budgetTierLabel+" allowance is limiting some activity choices. Consider a higher comfort tier or a more budget-conscious travel style.";
      }else if(!stops){
        budgetFit.textContent="No curated, costed activities are available for this destination yet. Try another destination or add activities manually.";
      }else if(plannedPerPerson<budgetMinPerPerson){
        budgetFit.classList.add("is-good");
        budgetFit.textContent="Your planned activity costs are comfortably within the selected allowance. Add optional experiences or enjoy the savings.";
      }else{
        budgetFit.classList.add("is-good");
        budgetFit.textContent="Good fit: planned activities are within your "+budgetTierLabel+" trip allowance.";
      }
    }
    $("budget-planned").textContent=money(plannedPerPerson);
    $("budget-remaining").textContent=money(remaining);
    $("budget-remaining").classList.toggle("over-budget",remaining<0);
    $("budget-daily").textContent=money(days?Math.max(0,remaining)/days:Math.max(0,remaining));
    const pct=groupBudget?Math.min(100,Math.max(0,groupSpend/groupBudget*100)):0;
    $("budget-bar-fill").style.width=pct+"%";
    const totals={food:0,transport:0,stay:0,experiences:0};
    scheduledActivities.forEach(a=>{
      const cost=Number(a.cost)||0,kind=String(a.category||"").toLowerCase();
      if(kind==="food")totals.food+=cost;
      else if(kind==="transport")totals.transport+=cost;
      else if(kind==="stay")totals.stay+=cost;
      else totals.experiences+=cost;
    });
    const breakdown=$("budget-category-list");breakdown.replaceChildren();
    [["foodSpend",totals.food],["transportSpend",totals.transport],["staySpend",totals.stay],["experienceSpend",totals.experiences]].filter(([,value])=>value>0).forEach(([key,value])=>{
      const row=document.createElement("div");row.className="budget-category-row";
      const label=document.createElement("span");label.textContent=t(key);
      const amount=document.createElement("strong");amount.textContent=money(value);
      row.append(label,amount);breakdown.append(row);
    });
    if(!breakdown.children.length){const empty=document.createElement("span");empty.className="empty-state";empty.textContent=t("noActivities");breakdown.append(empty);}
  }

  function renderExpenses(){
    const expenses=Array.isArray(state.trip.expenses)?state.trip.expenses:[];
    const travellers=Math.max(1,Number(state.trip.travellers)||1);
    const total=expenses.reduce((sum,item)=>sum+(Number(item.amount)||0),0);
    const groupBudget=(Number(state.trip.budget)||0)*travellers;
    $("actual-total").textContent=money(total);
    $("actual-per-person").textContent=money(total/travellers);
    $("actual-remaining").textContent=money(groupBudget-total);
    $("actual-remaining").classList.toggle("over-budget",groupBudget-total<0);
    const host=$("actual-expense-list");host.replaceChildren();
    if(!expenses.length){const empty=document.createElement("p");empty.className="empty-state";empty.textContent=t("noExpenses");host.append(empty);return;}
    [...expenses].sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).forEach(item=>{
      const row=document.createElement("article");row.className="expense-item";
      const info=document.createElement("div");info.className="expense-item-info";
      const title=document.createElement("strong");title.textContent=item.description||"Expense";
      const meta=document.createElement("span");const categoryLabel=item.category==="Experience"?t("experienceSpend"):t(String(item.category||"").toLowerCase());
      meta.textContent=fmtDate(item.date||iso(today))+" · "+categoryLabel;
      info.append(title,meta);
      const amount=document.createElement("strong");amount.className="expense-item-amount";amount.textContent=money(item.amount);
      const remove=document.createElement("button");remove.type="button";remove.className="expense-remove";remove.textContent="×";remove.setAttribute("aria-label",t("removeExpense")+" "+(item.description||""));
      remove.addEventListener("click",()=>removeExpense(item.id));
      row.append(info,amount,remove);host.append(row);
    });
  }
  function removeExpense(id){
    state.trip.expenses=(state.trip.expenses||[]).filter(item=>item.id!==id);
    render();save(true);toast(t("removeExpense"));
  }
  function addExpense(event){
    event.preventDefault();
    const description=$("expense-description").value.trim();
    const amount=toINR(Number($("expense-amount").value)||0);
    if(!description||!(amount>0)){toast("Add a description and an amount greater than zero.");return;}
    state.trip.expenses=state.trip.expenses||[];
    state.trip.expenses.push({id:uid(),description,category:$("expense-category").value,date:$("expense-date").value||iso(today),amount});
    $("expense-form").reset();$("expense-date").value=iso(today);
    render();save(true);toast(t("addExpense"));
  }

  function mapCenter(){
    const key=tripKey(state.trip.destination),d=key?destinations[key]:null;
    return d?[d.lat,d.lon]:(state.customCenter||[20.5937,78.9629]);
  }
  function mapZoom(){
    return tripKey(state.trip.destination)||state.customCenter?11:4;
  }
  async function resolveDestinationMapCenter(){
    const destination=String(state.trip.destination||"").trim();
    const signature=destination.toLowerCase();
    if(state.geoLookupFor===signature)return;
    state.geoLookupFor=signature;
    if(tripKey(destination)){state.customCenter=null;return;}
    try{
      const query=encodeURIComponent(destination);
      const response=await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q="+query,{headers:{Accept:"application/json"}});
      if(!response.ok)return;
      const results=await response.json();
      if(results[0]){
        state.customCenter=[Number(results[0].lat),Number(results[0].lon)];
        if(state.map)state.map.setView(state.customCenter,11);
      }
    }catch(error){console.info("Could not centre the map for this custom destination.");}
  }
  function initMap(){
    if(!window.L){$("trip-map").innerHTML='<p class="empty-state" style="padding:20px">Map library could not load. Your itinerary still works without the map.</p>';return;}
    state.map=L.map("trip-map",{scrollWheelZoom:false}).setView(mapCenter(),mapZoom());
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"&copy; OpenStreetMap"}).addTo(state.map);
    renderMap();
  }
  function renderMap(){
    if(!state.map)return;
    state.markers.forEach(m=>m.remove());state.markers=[];
    if(state.route){state.route.remove();state.route=null;}
    const items=allActivities().filter(a=>Number.isFinite(Number(a.lat))&&Number.isFinite(Number(a.lon)));
    const points=[];
    items.forEach((a,i)=>{
      const isIdea=a.day===-1;
      const dayColors=["#087f8c","#7256a8","#d07835","#287c58","#b34c70"];
      const dayColor=isIdea?"#b97835":dayColors[a.day%dayColors.length];
      const marker=L.circleMarker([Number(a.lat),Number(a.lon)],{radius:9,color:dayColor,fillColor:dayColor,fillOpacity:.92,weight:2}).addTo(state.map);
      const endpoint=!isIdea&&a.day===0&&i===0?" · Start":!isIdea&&a.day===state.trip.days.length-1&&i===items.length-1?" · End":"";
      marker.bindPopup("<strong>"+escapeHtml(a.name)+"</strong><span>"+(isIdea?"Saved idea":"Day "+(a.day+1)+endpoint+" · "+escapeHtml(a.time||""))+"</span>");
      state.markers.push(marker);if(!isIdea)points.push([Number(a.lat),Number(a.lon)]);
    });
    if(points.length>1)state.route=L.polyline(points,{color:"#087f8c",weight:3,opacity:.65,dashArray:"5 7"}).addTo(state.map);
    if(items.length)state.map.fitBounds(items.map(a=>[Number(a.lat),Number(a.lon)]),{padding:[25,25],maxZoom:13});
    else state.map.setView(mapCenter(),mapZoom());
    setTimeout(()=>state.map.invalidateSize(),80);
  }
  function escapeHtml(text){return String(text).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function render(){
    renderDays();renderIdeas();renderLibrary();renderStats();renderExpenses();renderMap();
  }
  function moveActivityToContainer(id,sourceIsIdea,targetKind,targetDay,beforeId=null){
    let activity=null,sourceDay=-1,sourceIndex=-1;
    if(sourceIsIdea){
      const index=(state.trip.ideas||[]).findIndex(item=>item.id===id);
      if(index<0)return;
      sourceIndex=index;activity=state.trip.ideas.splice(index,1)[0];
    }else{
      for(let dayIndex=0;dayIndex<state.trip.days.length;dayIndex++){
        const index=state.trip.days[dayIndex].activities.findIndex(item=>item.id===id);
        if(index>=0){sourceDay=dayIndex;sourceIndex=index;activity=state.trip.days[dayIndex].activities.splice(index,1)[0];break;}
      }
      if(!activity)return;
    }
    let destination;
    if(targetKind==="ideas"){
      activity.day=-1;state.trip.ideas=state.trip.ideas||[];destination=state.trip.ideas;
    }else{
      const index=Math.max(0,Math.min(state.trip.days.length-1,Number(targetDay)||0));
      const warning=placementWarning(activity,index);
      if(warning&&!window.confirm(warning)){
        if(sourceIsIdea)state.trip.ideas.splice(sourceIndex,0,activity);
        else state.trip.days[sourceDay].activities.splice(sourceIndex,0,activity);
        return;
      }
      activity.day=index;destination=state.trip.days[index].activities;
    }
    const insertAt=beforeId?destination.findIndex(item=>item.id===beforeId):-1;
    if(insertAt>=0)destination.splice(insertAt,0,activity);else destination.push(activity);
    if(targetKind==="day"){
      rescheduleDay(Number(targetDay));
      if(sourceDay>=0&&sourceDay!==Number(targetDay))rescheduleDay(sourceDay);
    }
    toast(targetKind==="ideas"?"Moved to unscheduled ideas.":"Added to Day "+(Number(targetDay)+1)+"; the day schedule was recalculated.");
    render();save(true);
  }
  function moveIdeaToDay(id,targetDay){
    if(!Number.isInteger(targetDay)||targetDay<0||targetDay>=state.trip.days.length)return;
    const exists=(state.trip.ideas||[]).some(activity=>activity.id===id);if(!exists)return;
    moveActivityToContainer(id,true,"day",targetDay);
  }
  function swapDayPlan(dayIndex,direction){
    const other=dayIndex+direction;if(other<0||other>=state.trip.days.length)return;
    const first=state.trip.days[dayIndex],second=state.trip.days[other];
    [first.activities,second.activities]=[second.activities,first.activities];
    first.activities.forEach(a=>a.day=dayIndex);second.activities.forEach(a=>a.day=other);
    rescheduleDay(dayIndex);rescheduleDay(other);
    render();save(true);toast(t("daySwapped")+" · schedules recalculated");
  }
  function removeActivity(id){
    let removed=null,sourceDay=-1;
    state.trip.days.forEach((day,index)=>{
      const activityIndex=day.activities.findIndex(a=>a.id===id);
      if(activityIndex>=0){removed=day.activities.splice(activityIndex,1)[0];sourceDay=index;}
    });
    if(!removed){state.trip.ideas=(state.trip.ideas||[]).filter(a=>a.id!==id);render();save(true);return;}
    state.trip.ideas=state.trip.ideas||[];
    state.trip.ideas.push({...removed,day:-1,suggestedDay:sourceDay});
    rescheduleDay(sourceDay);render();save(true);toast("Moved to Day "+(sourceDay+1)+" suggestions; remaining stops rescheduled.");
  }
  function openDialog(dayIndex=0){
    updateDayOptions($("activity-day"),dayIndex);$("activity-day").disabled=false;
    const form=$("activity-form");form.dataset.mode="add";delete form.dataset.activityId;
    $("activity-name").value="";$("activity-note").value="";$("activity-time").value="10:00";$("activity-duration").value="90";$("activity-cost").value="0";$("activity-location").value="";
    $("dialog-title").textContent=t("addActivity");$("activity-submit-button").textContent=t("addToItinerary");$("save-as-idea").hidden=false;
    $("activity-dialog").showModal();
  }
  function openEditDialog(activity){
    updateDayOptions($("activity-day"),Number.isInteger(activity.day)?activity.day:0);
    const form=$("activity-form");form.dataset.mode="edit";form.dataset.activityId=activity.id;$("activity-day").disabled=true;
    $("activity-name").value=activity.name||"";$("activity-note").value=activity.note||"";$("activity-time").value=activity.time==="Anytime"?"":(activity.time||"");$("activity-duration").value=activity.durationMinutes||dayTools.defaultFor(activity.category);
    $("activity-cost").value=Math.round(fromINR(Number(activity.cost)||0));$("activity-location").value=activity.location||"";
    $("activity-category").value=activity.category||"Attraction";
    $("dialog-title").textContent=t("edit")+" activity";$("activity-submit-button").textContent=t("edit");$("save-as-idea").hidden=true;
    $("activity-dialog").showModal();
  }
  function activityFromForm(){
    const name=$("activity-name").value.trim();if(!name){toast("Give your activity a name first.");return null;}
    const duration=Number($("activity-duration").value)||90;
    const activity={name,note:$("activity-note").value.trim(),time:$("activity-time").value||"Anytime",durationMinutes:Math.min(720,Math.max(15,Math.round(duration/15)*15)),category:$("activity-category").value,cost:toINR(Number($("activity-cost").value)||0),location:$("activity-location").value.trim()};
    return activity;
  }
  async function geocode(activity){
    if(!activity.location)return;
    try{
      const query=encodeURIComponent(activity.location+", "+state.trip.destination);
      const cacheKey="travlzi.geo."+query;
      const cached=JSON.parse(localStorage.getItem(cacheKey)||"null");
      if(cached&&Number.isFinite(cached.lat)&&Number.isFinite(cached.lon)){activity.lat=cached.lat;activity.lon=cached.lon;return;}
      const wait=Math.max(0,1100-(Date.now()-state.lastGeocodeAt));
      if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
      state.lastGeocodeAt=Date.now();
      const response=await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q="+query,{headers:{Accept:"application/json"}});
      if(!response.ok)return;const results=await response.json();
      if(results[0]){
        activity.lat=Number(results[0].lat);activity.lon=Number(results[0].lon);
        localStorage.setItem(cacheKey,JSON.stringify({lat:activity.lat,lon:activity.lon}));
      }
    }catch(error){console.info("Could not look up this activity location.");}
  }
  async function submitActivity(asIdea=false){
    const a=activityFromForm();if(!a)return;
    const form=$("activity-form"),mode=form.dataset.mode||"add",existingId=form.dataset.activityId;
    const dayIndex=Number($("activity-day").value)||0;
    if(mode==="edit"&&existingId){
      let existing=null,existingDay=-1,existingIndex=-1;
      state.trip.days.forEach((day,index)=>{const found=day.activities.findIndex(item=>item.id===existingId);if(found>=0){existing=day.activities[found];existingDay=index;existingIndex=found;}});
      if(!existing){toast("That activity is no longer in the itinerary.");$("activity-dialog").close();return;}
      const locationChanged=a.location&&a.location!==existing.location;
      const updated={...existing,...a,id:existing.id,lat:existing.lat,lon:existing.lon,day:existingDay};
      if(locationChanged)await geocode(updated);
      const warning=placementWarning(updated,existingDay,existingId);
      if(warning&&!window.confirm(warning))return;
      state.trip.days[existingDay].activities[existingIndex]=updated;rescheduleDay(existingDay);
      toast("Activity updated · day schedule recalculated.");
    }else{
      const activity={...a,id:uid(),day:dayIndex};
      await geocode(activity);
      if(asIdea)state.trip.ideas.push(activity);
      else{
        const warning=placementWarning(activity,dayIndex);
        if(warning&&!window.confirm(warning))return;
        state.trip.days[dayIndex].activities.push(activity);rescheduleDay(dayIndex);
      }
      toast(asIdea?t("keepAsIdea"):t("added")+" · day schedule updated");
    }
    $("activity-dialog").close();render();save(true);
  }
  function exportTrip(){
    const originalTitle=document.title;
    const destination=state.trip?.destination||"Trip";
    const safeDestination=String(destination).replace(/[^a-z0-9 -]/gi,"").trim().replace(/\s+/g,"-");
    document.title="Travlzi-"+(safeDestination||"Itinerary");
    window.addEventListener("afterprint",()=>{document.title=originalTitle;},{once:true});
    window.print();
  }
  async function discoverOpenStreetMapPlaces(destination){
    const clean=String(destination||"").trim().replace(/[^a-zA-Z0-9 -]/g,"").slice(0,80);
    if(!clean)return null;
    const cacheKey="travlzi.osm.places.v3."+clean.toLowerCase();
    try{
      const cached=JSON.parse(localStorage.getItem(cacheKey)||"null");
      if(cached&&cached.savedAt&&Date.now()-cached.savedAt<30*24*60*60*1000&&Array.isArray(cached.places)&&cached.places.length){
        return {name:clean,lat:cached.lat,lon:cached.lon,places:cached.places,source:"OpenStreetMap"};
      }
    }catch(error){}
    const areaName=/^(puducherry|pondicherry)$/i.test(clean)?"Puducherry|Pondicherry":(/^new york city$/i.test(clean)?"New York":clean);
    const query='[out:json][timeout:35];area["name"~"^('+areaName+')$",i]["boundary"="administrative"]["admin_level"~"4|5|6|7|8|9|10"]->.city;(nwr(area.city)["tourism"~"attraction|museum|viewpoint|zoo|theme_park|gallery|aquarium|artwork"];nwr(area.city)["historic"];nwr(area.city)["leisure"~"park|garden|water_park|nature_reserve"];nwr(area.city)["amenity"~"place_of_worship|marketplace|restaurant|cafe|fast_food|food_court|arts_centre|theatre"];nwr(area.city)["shop"~"mall|department_store|craft"];nwr(area.city)["natural"~"beach|waterfall"];nwr(area.city)["waterway"="waterfall"];);out center tags 250;';
    const endpoint=(window.TRAVLZI_CONFIG&&window.TRAVLZI_CONFIG.placesEndpoint)||"https://overpass.private.coffee/api/interpreter";
    const response=await fetch(endpoint+"?data="+encodeURIComponent(query),{headers:{Accept:"application/json"}});
    if(!response.ok)throw new Error("OpenStreetMap lookup returned "+response.status);
    const payload=await response.json(),seen=new Set(),places=[];
    const score=tags=>{
      const tourism=tags.tourism||"",amenity=tags.amenity||"",leisure=tags.leisure||"",shop=tags.shop||"";
      let value=0;
      if(["attraction","museum","viewpoint","zoo","theme_park","gallery","aquarium"].includes(tourism))value+=10;
      if(tags.historic)value+=9;
      if(["place_of_worship","marketplace","arts_centre","theatre"].includes(amenity))value+=8;
      if(["park","garden","nature_reserve","water_park"].includes(leisure))value+=7;
      if(tags.natural==="beach"||tags.natural==="waterfall"||tags.waterway==="waterfall")value+=7;
      if(["craft","mall","department_store"].includes(shop))value+=5;
      if(["restaurant","cafe","fast_food","food_court"].includes(amenity))value+=2;
      return value;
    };
    (payload.elements||[]).forEach(element=>{
      const tags=element.tags||{},name=tags.name||tags["name:en"]||tags.official_name;
      const lat=Number(element.lat??element.center?.lat),lon=Number(element.lon??element.center?.lon);
      if(!name||!Number.isFinite(lat)||!Number.isFinite(lon)||seen.has(name.toLowerCase()))return;
      const tourism=tags.tourism||"",amenity=tags.amenity||"",leisure=tags.leisure||"",shop=tags.shop||"";
      const category=["restaurant","cafe","fast_food","food_court"].includes(amenity)?"Food":(["park","garden","nature_reserve","water_park"].includes(leisure)||tags.natural==="beach"||tags.natural==="waterfall"||tags.waterway==="waterfall")?"Nature":(tourism==="museum"||tourism==="gallery"||tags.historic||amenity==="place_of_worship"||amenity==="marketplace"||amenity==="arts_centre"||amenity==="theatre"||shop==="craft"||shop==="mall"||shop==="department_store")?"Culture":"Attraction";
      const note=category==="Food"?"OpenStreetMap-listed food place. Check current opening hours, menu, suitability and prices before visiting.":"OpenStreetMap-listed place. Confirm current opening hours, entry rules, accessibility and local conditions before visiting.";
      const duration=category==="Food"?60:category==="Nature"?90:category==="Culture"?90:75;
      places.push({name,note,category,time:["09:00","10:30","12:00","14:00","16:00","17:30"][places.length%6],lat,lon,duration,rank:score(tags)});
      seen.add(name.toLowerCase());
    });
    places.sort((a,b)=>b.rank-a.rank||a.name.localeCompare(b.name));
    if(!places.length)return null;
    const mapped=places.slice(0,180).map(place=>[place.name,place.note,place.category,place.time,0,place.lat,place.lon,false,place.duration]);
    const centre=mapped.slice(0,Math.min(60,mapped.length));
    const result={name:clean,lat:centre.reduce((n,p)=>n+p[5],0)/centre.length,lon:centre.reduce((n,p)=>n+p[6],0)/centre.length,places:mapped,source:"OpenStreetMap"};
    try{localStorage.setItem(cacheKey,JSON.stringify({...result,savedAt:Date.now()}));}catch(error){}
    return result;
  }
  function refreshTrip(surprise=false){
    if(!updateTripFromForm())return;
    state.trip.generation=null;state.trip.aiSummary="";state.trip.aiStatusNote="";state.trip.aiRecommendations=[];state.trip.travelAccess=null;state.trip.aiBudgetNotes="";
    state.trip.days=buildDays(state.trip,surprise);
    render();save(true);
    toast(surprise?"A fresh combination of places is ready.":"Your itinerary has been refreshed around your preferences.");
  }
  function refreshDay(dayIndex){
    if(!state.trip.days[dayIndex])return;
    state.trip.generation=null;state.trip.aiSummary="";state.trip.aiStatusNote="";state.trip.aiRecommendations=[];state.trip.travelAccess=null;state.trip.aiBudgetNotes="";
    const rebuilt=buildDays(state.trip,true),used=new Set(state.trip.days.flatMap((day,index)=>index===dayIndex?[]:day.activities.map(activity=>String(activity.name||"").toLowerCase())));
    const replacement=(rebuilt[dayIndex]?.activities||[]).filter(activity=>!used.has(String(activity.name||"").toLowerCase()));
    if(!replacement.length){toast("No unused curated alternatives fit this day yet. Add ideas from the activity library.");return;}
    state.trip.days[dayIndex].activities=replacement;replacement.forEach(activity=>activity.day=dayIndex);
    render();save(true);toast("Day "+(dayIndex+1)+" has been refreshed.");
  }
  async function requestDeterministicBackendPlan(trip, placeLibrary){
    const healthResponse=await fetch(API_BASE+"/health",{cache:"no-store"});
    if(!healthResponse.ok)throw new Error("Planner health check unavailable");
    const health=await healthResponse.json();
    // Older deployments still point /api/itinerary at the Bedrock implementation.
    // Do not call that route until the deterministic backend advertises itself.
    if(health.plannerEngine!=="deterministic-v2")throw new Error("Deterministic backend deployment is pending");
    const sourcePlaces=Array.isArray(placeLibrary)?placeLibrary:libraryPlaces();
    const candidates=sourcePlaces.filter(place=>
      place[5]!==null&&place[5]!==undefined&&place[6]!==null&&place[6]!==undefined&&Number.isFinite(Number(place[5]))&&Number.isFinite(Number(place[6]))
    ).slice(0,100).map((place,index)=>({
      id:(String(place[0]).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,48)||"place")+"-"+index,
      name:String(place[0]).slice(0,90),
      note:String(place[1]||"").slice(0,120),
      category:["Attraction","Food","Nature","Culture"].includes(place[2])?place[2]:"Attraction",
      lat:Number(place[5]),lon:Number(place[6]),
      cost:Math.max(0,Number(place[4])||0),costKnown:place[7]!==false,
      durationMinutes:Number(place[8])||dayTools.defaultFor(place[2]),
      familyFit:["easy","moderate","challenging"].includes(place[9])?place[9]:"moderate"
    }));
    if(!candidates.length)throw new Error("No mapped place catalogue is available");
    const payload={
      destination:normalisePlaceInput(trip.destination),origin:normalisePlaceInput(trip.origin)||"",
      startDate:trip.startDate,endDate:trip.endDate,
      travellers:Math.max(1,Number(trip.travellers)||1),
      travelParty:trip.travelParty||"mixed",
      style:trip.travelStyle||"balanced",
      interests:(Array.isArray(trip.interests)?trip.interests:[]).join(","),
      budgetMinPerPerson:Math.max(0,Number(trip.budgetMin)||0),
      budgetPerPerson:Math.max(0,Number(trip.budget)||0),budgetTier:trip.budgetTier||"economy",
      candidatePlaces:candidates
    };
    const response=await fetch(ITINERARY_API,{
      method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify(payload)
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(result.error||"The planning service could not build this trip");
    if(!Array.isArray(result.days)||!result.days.length)throw new Error("The planning service returned an incomplete itinerary");
    return result;
  }
  async function smartBuild(){
    if(!updateTripFromForm())return;
    // Pricing is a local benchmark calculation; itinerary creation itself does not call AI.
    await loadTripCostEstimate();
    if(!updateTripFromForm())return;
    const maxBudgetInr=toINR(Number($("budget-max").value)||0);
    const minimumRequired=Number(state.minimumRequiredPerPerson)||0;
    if(!minimumRequired&&tripKey(state.trip.destination)){
      toast("We could not calculate this destination’s minimum trip cost. Please try again before building the itinerary.");
      return;
    }
    if(minimumRequired>0&&maxBudgetInr<minimumRequired){
      toast("This trip needs at least "+money(minimumRequired)+" per person for the selected travel, stay and essentials. Increase your maximum budget or change the trip details.");
      $("budget-max").focus();
      return;
    }
    const normalized=String(state.trip.destination||"").trim().toLowerCase();
    let discoveryNote="";
    if(!discoveredDestinations[normalized]){
      toast("Finding mapped places for "+state.trip.destination+"…");
      try{
        const result=await discoverOpenStreetMapPlaces(state.trip.destination);
        if(result)discoveredDestinations[normalized]=result;
        else discoveryNote="No additional mapped places were found; using Travlzi's curated guide.";
      }catch(error){
        console.warn("OpenStreetMap place discovery unavailable; using Travlzi's curated catalogue where available.",error);
        discoveryNote="Live place discovery was unavailable; using Travlzi's curated guide.";
      }
    }
    state.trip.generation=null;
    state.trip.aiSummary="";
    state.trip.aiStatusNote="Built by Travlzi's deterministic planning engine · no AI required";
    state.trip.aiRecommendations=[];
    state.trip.travelAccess=null;
    state.trip.aiBudgetNotes="";
    state.trip.routeNotes=[];
    let engineNote="",backendRecommendations=[];
    try{
      const planned=await requestDeterministicBackendPlan(state.trip);
      backendRecommendations=Array.isArray(planned.recommendations)?planned.recommendations:[];
      state.trip.days=planned.days.map((day,index)=>({
        ...day,activities:(day.activities||[]).map(activity=>({...activity,id:activity.id||uid(),day:index}))
      }));
      state.trip.travelAccess=planned.travelAccess||null;
      state.trip.routeNotes=Array.isArray(planned.routeNotes)?planned.routeNotes:[];
      state.trip.planning=planned.planning||null;
      state.trip.aiSummary=planned.summary||"";
      state.trip.aiBudgetNotes=planned.budgetNotes||"";
      engineNote="The server-side deterministic planner scheduled the trip.";
    }catch(error){
      console.info("Using the browser planner until the deterministic backend is deployed:",error.message);
      state.trip.days=buildDays(state.trip);
      engineNote="Using Travlzi's local planner; server-side scheduling will activate after the backend update is deployed.";
    }
    state.trip.ideas=backendRecommendations.map(item=>({...item,id:item.id||uid(),day:-1}));
    state.customCenter=null;
    render();
    save(true);
    renderTripCostEstimate();
    await resolveDestinationMapCenter();
    const stopCount=state.trip.days.reduce((sum,day)=>sum+day.activities.length,0);
    if(!stopCount){
      toast("We couldn't find mapped places for this destination yet. You can add places manually or try again later. "+discoveryNote);
      return;
    }
    toast("Your itinerary is ready. Travlzi planned around trip length, arrival/departure transfers, nearby places and afternoon time. "+engineNote+" "+discoveryNote);
    window.dispatchEvent(new CustomEvent("travlzi:itinerary-built",{detail:{destination:state.trip.destination}}));
  }
    function suggestTweak(){
    const ideas=[
      "Try leaving one afternoon free for an unplanned discovery.",
      "Add a local breakfast or food market to experience the destination like a local.",
      "Group nearby attractions on the same day to reduce travel time.",
      "Keep your first day light so there is room for the journey and check-in.",
      "Add a nature stop or viewpoint around sunset for a slower finish."
    ];
    const suggestion=ideas[Math.floor(Math.random()*ideas.length)];toast(suggestion);
  }
  function readDraggedActivity(event){
    try{return JSON.parse(event.dataTransfer.getData("text/plain"));}catch{return null;}
  }
  function clearDropStyles(){
    document.querySelectorAll(".drop-active,.drop-target").forEach(node=>node.classList.remove("drop-active","drop-target"));
    document.querySelectorAll("[aria-grabbed=true]").forEach(node=>node.setAttribute("aria-grabbed","false"));
  }
  function enableActivityDragDrop(){
    const days=$("days-container"),ideas=$("unscheduled-list");
    [days,ideas].forEach(container=>{
      container.addEventListener("dragstart",event=>{
        const card=event.target.closest(".activity-card,.idea-card");
        if(!card||!container.contains(card))return;
        event.dataTransfer.effectAllowed="move";
        event.dataTransfer.setData("text/plain",JSON.stringify({id:card.dataset.id,idea:card.dataset.idea==="true"}));
        card.classList.add("dragging");card.setAttribute("aria-grabbed","true");
      });
      container.addEventListener("dragover",event=>{
        const list=event.target.closest(".activity-list")||event.target.closest("#unscheduled-list");
        if(!list||!container.contains(list))return;
        event.preventDefault();event.dataTransfer.dropEffect="move";list.classList.add("drop-active");
        const target=event.target.closest(".activity-card,.idea-card");
        container.querySelectorAll(".drop-target").forEach(node=>node.classList.remove("drop-target"));
        if(target)target.classList.add("drop-target");
      });
      container.addEventListener("dragleave",event=>{
        if(!container.contains(event.relatedTarget))container.querySelectorAll(".drop-active,.drop-target").forEach(node=>node.classList.remove("drop-active","drop-target"));
      });
      container.addEventListener("drop",event=>{
        const list=event.target.closest(".activity-list")||event.target.closest("#unscheduled-list");
        if(!list||!container.contains(list))return;
        event.preventDefault();const payload=readDraggedActivity(event);
        if(!payload?.id)return;
        const target=event.target.closest(".activity-card,.idea-card");
        const cards=Array.from(list.querySelectorAll(".activity-card,.idea-card")).filter(card=>card.dataset.id!==payload.id);
        let beforeId=null;
        if(target&&target.dataset.id!==payload.id){
          const targetIndex=cards.indexOf(target);
          const rect=target.getBoundingClientRect();
          const insertAfter=event.clientY>rect.top+rect.height/2;
          const next=cards[targetIndex+(insertAfter?1:0)];
          beforeId=next?.dataset.id||null;
        }
        if(list.id==="unscheduled-list")moveActivityToContainer(payload.id,payload.idea,"ideas",undefined,beforeId);
        else moveActivityToContainer(payload.id,payload.idea,"day",Number(list.dataset.day),beforeId);
        clearDropStyles();
      });
      container.addEventListener("dragend",clearDropStyles);
    });
  }
  // Activities stay within their day; day arrows swap complete day plans.
  async function loadDestinationStory(requested){
    if(!requested)return;
    const slugify=value=>String(value||"").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    const requestedSlug=slugify(requested);
    const story=$("destination-story");
    const genericIntro=$("planner-intro");
    try{
      const response=await fetch("destinations.html",{cache:"no-cache"});
      if(!response.ok)throw new Error("Destination collection unavailable");
      const documentCopy=new DOMParser().parseFromString(await response.text(),"text/html");
      const card=Array.from(documentCopy.querySelectorAll(".explore-card")).find(item=>slugify(item.querySelector("h3")?.textContent)===requestedSlug);
      if(!card)throw new Error("Destination not found");
      const name=card.querySelector("h3")?.textContent.trim()||requested;
      const country=card.querySelector(".place-country")?.textContent.trim()||"A PLACE TO EXPLORE";
      const description=card.querySelector(".explore-card-body>p")?.textContent.trim()||"Discover the character, culture and experiences that make this place special.";
      const fact=card.querySelector(".fact")?.innerText.replace(/^A little-known detail\s*/i,"").trim()||"Every destination has a story waiting to be discovered.";
      const photo=card.querySelector("img")?.getAttribute("src");
      const image=$("destination-story-image");
      if(photo){image.src=photo;image.alt="A view of "+name;}
      image.onerror=()=>{image.onerror=null;image.src="https://images.unsplash.com/photo-1500530850857-b586d89ba3ee?auto=format&fit=crop&w=1600&q=85";};
      $("destination-story-kicker").textContent=country+" · YOUR TRIP STARTS HERE";
      const title=$("destination-story-title");
      title.replaceChildren(document.createTextNode(name+", "));
      const emphasis=document.createElement("em");emphasis.textContent="your next story.";title.append(emphasis);
      $("destination-story-description").textContent=description;
      $("destination-story-fact").textContent=fact;
      story.hidden=false;
      genericIntro.hidden=true;
      document.title="Plan your "+name+" trip — Travlzi";
      state.trip.destination=name;
      state.trip.days=[];
      state.trip.ideas=[];
      setFormFromTrip();
      const normalized=name.trim().toLowerCase();
      if(!tripKey(name)&&!discoveredDestinations[normalized]){
        toast("Finding real places for "+name+"…");
        try{
          const discovered=await discoverOpenStreetMapPlaces(name);
          if(discovered)discoveredDestinations[normalized]=discovered;
        }catch(discoveryError){
          console.info("Live place discovery was unavailable for "+name,discoveryError);
        }
      }
      state.trip.days=buildDays(state.trip);
      render();
      save(true);
      loadTripCostEstimate({rebuildItinerary:true});
      resolveDestinationMapCenter();
      if(!state.trip.days.some(day=>day.activities.length)){
        toast("Your "+name+" plan is ready to customise. No verified place list was available yet, so you can add stops manually.");
      }
    }catch(error){
      console.info("Could not load the destination introduction.",error);
    }
  }

  $("trip-form").addEventListener("submit",event=>{event.preventDefault();smartBuild();});
  const shareTripButton=$("share-trip-link");
  shareTripButton?.addEventListener("click",async()=>{
    const params=new URLSearchParams();
    const trip={origin:$("origin").value.trim(),destination:$("destination").value.trim(),startDate:$("start-date").value,endDate:$("end-date").value,adults:$("adults").value,travellers:$("travellers").value,childAges:$("child-ages").value,travelStyle:$("travel-style").value,travelParty:$("travel-party").value,interests:Array.from(document.querySelectorAll('input[name="trip-interest"]:checked')).map(input=>input.value).join(","),budgetTier:$("budget-tier")?.value||"economy"};
    Object.entries(trip).forEach(([key,value])=>{if(value!==""&&value!==null&&value!==undefined)params.set(key,value);});
    const url=new URL("planner.html",window.location.href);url.search=params.toString();
    try{
      if(navigator.share) await navigator.share({title:"Our Travlzi trip plan",url:url.href});
      else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url.href);toast("Shareable trip link copied.");}
      else {window.prompt("Copy this shareable trip link:",url.href);}
    }catch(error){if(error?.name!=="AbortError")toast("Could not share the link. Please try again.");}
  });
  $("expense-form").addEventListener("submit",addExpense);
  $("add-activity-button").addEventListener("click",openDialog);
  $("activity-form").addEventListener("submit",event=>{event.preventDefault();submitActivity(false);});
  $("save-as-idea").addEventListener("click",()=>submitActivity(true));
  $("dialog-close").addEventListener("click",()=>$("activity-dialog").close());
  $("activity-dialog").addEventListener("click",event=>{if(event.target===$("activity-dialog"))$("activity-dialog").close();});
  $("export-button").addEventListener("click",exportTrip);
  $("regenerate-trip").addEventListener("click",()=>refreshTrip(false));
  $("surprise-trip").addEventListener("click",()=>refreshTrip(true));

  $("suggest-button").addEventListener("click",suggestTweak);
  $("map-reset").addEventListener("click",()=>{if(state.map)state.map.setView(mapCenter(),mapZoom());});
  $("planner-party-picker").addEventListener("click",event=>{
    const button=event.target.closest("[data-planner-adjust]");if(!button)return;event.preventDefault();
    const current=readPartyFromForm(),kind=button.dataset.plannerAdjust,step=Number(button.dataset.step);let adults=current.adults,ages=current.childAges.slice();
    if(kind==="adults")adults=Math.max(1,Math.min(999,adults+step));
    else if(ages.length+step>=0&&ages.length+step<=998&&adults+ages.length+step<=999){if(step>0)ages.push(8);else ages.pop();}
    renderPartyPicker(adults,ages);$("travellers").dispatchEvent(new Event("change",{bubbles:true}));
  });
  $("planner-party-picker").addEventListener("change",event=>{
    if(!event.target.matches("[data-planner-child-age]"))return;
    const ages=Array.from($("planner-child-age-fields").querySelectorAll("[data-planner-child-age]")).map(select=>Number(select.value));$("child-ages").value=normaliseChildAges(ages).join(",");
  });
  // Make the entire date field open the native picker, not only its tiny icon.
  document.addEventListener("pointerdown",event=>{
    const field=event.target.closest(".field");
    const dateInput=event.target.matches('input[type="date"]')?event.target:field?.querySelector('input[type="date"]');
    if(!dateInput)return;
    try{if(typeof dateInput.showPicker==="function")dateInput.showPicker();else dateInput.focus();}catch(error){dateInput.focus();}
  },true);
  document.addEventListener("click",event=>{["planner-party-picker",".advanced-preferences"].forEach(selector=>{const details=selector.startsWith(".")?document.querySelector(selector):$(selector);if(details?.open&&!details.contains(event.target))details.open=false;});});
  document.addEventListener("keydown",event=>{if(event.key!=="Escape")return;$("planner-party-picker").open=false;document.querySelector(".advanced-preferences")?.removeAttribute("open");});
  $("trip-form").addEventListener("change",event=>{
    if(event.target.name==="trip-interest"&&event.target.checked&&document.querySelectorAll('input[name="trip-interest"]:checked').length>3){event.target.checked=false;toast("Choose up to three interests.");}
    const previousBudget=Number(state.trip.budget)||0;
    if(updateTripFromForm()){
      const budgetCapChanged=(Number(state.trip.budget)||0)!==previousBudget;
      const itineraryChanged=budgetCapChanged||["destination","start-date","end-date","travellers","adults","child-ages","travel-style","travel-party"].includes(event.target.id)||event.target.name==="trip-interest"||event.target.matches("[data-planner-child-age]");
      if(itineraryChanged){
        state.trip.ideas=[];
        render();save(true);
        loadTripCostEstimate({rebuildItinerary:true});
        resolveDestinationMapCenter();
      }else{
        render();save(true);
      }
    }
  });
  $("language-select").addEventListener("change",event=>changeLanguage(event.target.value));
  $("currency-select").addEventListener("change",event=>changeCurrency(event.target.value));
  bindPlaceAutocomplete("destination","destination-options");bindPlaceAutocomplete("origin","origin-options");
  $("library-search").addEventListener("input",renderLibrary);
  $("library-category").addEventListener("change",renderLibrary);
  $("whatsapp-planner").addEventListener("click",event=>{
    const number="918147728538";const text="Hi Travlzi! I'd like help planning a "+state.trip.days.length+"-day trip to "+state.trip.destination+" from "+state.trip.origin+".";
    event.currentTarget.href="https://wa.me/"+number+"?text="+encodeURIComponent(text);
  });
  state.trip=load();const plannerParams=new URLSearchParams(window.location.search);const requestedDestination=plannerParams.get("destination");if(requestedDestination){const chosen=requestedDestination.trim().slice(0,80);const changed=chosen.toLowerCase()!==String(state.trip.destination||"").trim().toLowerCase();state.trip.destination=chosen;if(changed){state.trip.days=buildDays(state.trip);state.trip.ideas=[];state.trip.expenses=[];state.trip.travelDetails={flight:{},hotel:{}};state.trip.budgetMin=10000;state.trip.budget=25000;}}if(plannerParams.get("origin"))state.trip.origin=plannerParams.get("origin").trim().slice(0,80);if(plannerParams.get("startDate"))state.trip.startDate=plannerParams.get("startDate");if(plannerParams.get("endDate"))state.trip.endDate=plannerParams.get("endDate");if(plannerParams.has("travelStyle"))state.trip.travelStyle=plannerParams.get("travelStyle");if(plannerParams.has("travelParty"))state.trip.travelParty=plannerParams.get("travelParty");if(plannerParams.has("interests"))state.trip.interests=plannerParams.get("interests").split(",").filter(Boolean).slice(0,3);if(plannerParams.has("budgetTier")&&["economy","premium","luxury"].includes(plannerParams.get("budgetTier")))state.trip.budgetTier=plannerParams.get("budgetTier");if(state.trip.startDate<iso(today)){state.trip.startDate=iso(today);if(state.trip.endDate<state.trip.startDate)state.trip.endDate=addDays(state.trip.startDate,2);state.trip.days=buildDays(state.trip);}const requestedTravellers=Number(plannerParams.get("travellers")),requestedAdults=Number(plannerParams.get("adults")),requestedChildAges=plannerParams.get("childAges");if(requestedChildAges!==null)state.trip.childAges=normaliseChildAges(requestedChildAges.split(",").filter(value=>value!=="").map(Number));if(Number.isInteger(requestedAdults)&&requestedAdults>=1&&requestedAdults<=999)state.trip.adults=requestedAdults;else if(Number.isInteger(requestedTravellers)&&requestedTravellers>=1&&requestedTravellers<=999)state.trip.adults=Math.max(1,requestedTravellers-(state.trip.childAges||[]).length);state.trip.travellers=(Number(state.trip.adults)||2)+(state.trip.childAges||[]).length;if(!Array.isArray(state.trip.days)||!state.trip.days.length||plannerParams.has("startDate")||plannerParams.has("endDate"))state.trip.days=buildDays(state.trip);setFormFromTrip();$("start-date").min=iso(today);$("end-date").min=$("start-date").value||iso(today);$("start-date").addEventListener("change",()=>{$("end-date").min=$("start-date").value||iso(today);});$("expense-date").value=iso(today);$("travel-vibe-preset").addEventListener("change",event=>{const [party,style]=event.target.value.split("-");$("travel-party").value=party;$("travel-style").value=style;});applyLanguage();renderStats();initMap();render();save(true);resolveDestinationMapCenter();loadCurrencyRates();loadSponsoredPartners();loadTripCostEstimate();loadDestinationStory(requestedDestination);

  // Public bridge used by optional planner enhancements.
  window.TRAVLZI_PLANNER = {
    async addNearbyEscape(config) {
      const nearby = destinations[String(config?.destinationKey || "").toLowerCase()];
      if (!nearby || !Array.isArray(nearby.places) || !nearby.places.length) return false;
      const extraDays = Math.max(1, Math.min(3, Number(config.extraDays) || 1));
      const previousDestination = String(state.trip.destination || "").trim();
      const previousEndDate = state.trip.endDate;
      const newEndDate = addDays(previousEndDate, extraDays);
      const extensionTrip = {
        ...state.trip,
        origin: previousDestination,
        destination: nearby.name,
        startDate: previousEndDate,
        endDate: newEndDate
      };
      let regenerated;
      try {
        // Generate the extension as a real destination itinerary. The first
        // generated day is the transfer day; the remaining days become the
        // new destination's sightseeing and final return days.
        regenerated = await requestDeterministicBackendPlan(extensionTrip, nearby.places);
      } catch (error) {
        console.warn("Could not regenerate the " + nearby.name + " extension:", error);
        toast("Travlzi couldn't regenerate the " + nearby.name + " extension. Your current itinerary has not been changed.");
        return false;
      }
      if (!Array.isArray(regenerated.days) || regenerated.days.length < extraDays + 1) {
        toast("Travlzi couldn't create enough days for " + nearby.name + ". Your current itinerary has not been changed.");
        return false;
      }

      const lastDelhiDayIndex = state.trip.days.length - 1;
      const lastDelhiDay = state.trip.days[lastDelhiDayIndex];
      if (!lastDelhiDay) return false;
      // The original final-day return-home block is no longer valid: the trip
      // now continues to another destination.
      lastDelhiDay.activities = (lastDelhiDay.activities || []).filter(activity =>
        !/pack, check out/i.test(String(activity.name || ""))
      );
      const transferMinutes = Math.max(60, Math.min(600, Number(config.transferMinutes) || 240));
      lastDelhiDay.activities.push({
        id:uid(),
        name:"Intercity transfer: " + previousDestination + " → " + nearby.name,
        note:"Leave after lunch for the onward journey to " + nearby.name + ". Allow approximately " + (transferMinutes / 60).toFixed(1) + " hours as a planning estimate; confirm the actual route, traffic and transport before travel.",
        category:"Transport",
        time:"14:00",
        durationMinutes:transferMinutes,
        cost:Math.max(0,Number(config.transportCostPerPerson)||0),
        costKnown:Number(config.transportCostPerPerson)>0,
        lat:nearby.lat,
        lon:nearby.lon,
        location:nearby.name,
        day:lastDelhiDayIndex,
        fixedBlock:true,
        escapeDestination:nearby.name
      });
      lastDelhiDay.activities.sort((a,b)=>String(a.time||"").localeCompare(String(b.time||"")));
      lastDelhiDay.planningNote="Day " + (lastDelhiDayIndex + 1) + " · " + previousDestination + " morning sightseeing, then onward transfer to " + nearby.name + " after lunch.";

      const appendedDays = regenerated.days.slice(1).map((day,offset) => ({
        ...day,
        date:addDays(previousEndDate,offset+1),
        activities:(day.activities||[]).map(activity => {
          const copy={...activity,id:activity.id||uid(),day:lastDelhiDayIndex+1+offset};
          if (/pack, check out/i.test(String(copy.name||""))) {
            copy.name="Pack, check out & return: " + nearby.name + " → " + (state.trip.origin || "your starting city");
            copy.note="Keep the afternoon from 2 PM for packing, checkout and the return journey from " + nearby.name + " to " + (state.trip.origin || "your starting city") + ". Confirm the suitable return route and allow enough travel time.";
            copy.category="Free time";
            copy.durationMinutes=240;
            copy.cost=0;
            copy.costKnown=false;
            copy.fixedBlock=true;
            copy.location=nearby.name;
          }
          return copy;
        }),
        planningNote:offset===extraDays-1
          ?"Final day in "+nearby.name+" · morning sightseeing, then pack, check out and begin the return journey after 2 PM."
          :"Full sightseeing day in "+nearby.name+" · keep time for meals and a comfortable pace."
      }));
      state.trip.days.push(...appendedDays);
      state.trip.endDate=newEndDate;
      state.trip.nearbyEscapes=Array.isArray(state.trip.nearbyEscapes)?state.trip.nearbyEscapes:[];
      state.trip.nearbyEscapes.push({destination:nearby.name,addedAt:new Date().toISOString(),extraDays,extraNights:Number(config.extraNights)||0});
      state.trip.routeSegments=Array.isArray(state.trip.routeSegments)?state.trip.routeSegments:[];
      state.trip.routeSegments.push({origin:previousDestination,destination:nearby.name,startDate:previousEndDate,endDate:newEndDate});
      const allowance=Number(config.additionalBudgetPerPerson)||0;
      state.trip.budget=(Number(state.trip.budget)||0)+allowance;
      state.trip.budgetMin=(Number(state.trip.budgetMin)||0)+allowance;
      setFormFromTrip();
      state.pricingEstimate=buildBenchmarkEstimate(state.trip);
      renderTripCostEstimate();
      render();
      save(true);
      toast(nearby.name+" added. The itinerary has been regenerated: the old return block is now an intercity transfer, followed by "+nearby.name+" and the revised return day.");
      return true;
    }
  };

})();