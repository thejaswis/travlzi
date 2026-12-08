const fallbackContent = {
  heroTitle: "Your kind of trip. More time to enjoy it.",
  heroSubtitle: "Tell us where you’re going, who’s coming, what you love and your budget. Travlzi shapes it into a flexible day-by-day itinerary you can make your own.",
  heroImage: "images/inverness-cover.webp",
  approachImage: "images/inverness-cover.webp",
  founderName: "Thejaswi",
  founderBio: "I believe the best journeys feel personal. Travlzi brings together destination know-how, thoughtful planning, and little details that turn a holiday into your story.",
  whatsappNumber: "918147728538",
  email: "supporttravlzi@amazon.com",
  destinations: [
    { name: "Kerala", country: "India", tag: "Slow & scenic", description: "Backwater mornings, misty tea gardens, and a slower kind of escape.", image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=900&q=85" },
    { name: "Bali", country: "Indonesia", tag: "Island energy", description: "Waterfalls, green rice terraces, beach sunsets, and hidden local gems.", image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=85" },
    { name: "Kyoto", country: "Japan", tag: "Culture & calm", description: "Quiet lanes, beautiful temples, seasonal colour, and unforgettable food.", image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=85" },
    { name: "Tokyo", country: "Japan", tag: "City lights & culture", description: "Neon-lit neighbourhoods, peaceful gardens, tiny ramen counters and a city that never runs out of surprises.", image: "https://images.unsplash.com/photo-1540959733332-eab4deaea20e?auto=format&fit=crop&w=1000&q=85" },
    { name: "Swiss Alps", country: "Switzerland", tag: "Mountain air", description: "Panoramic train rides, alpine villages, and big-sky mountain views.", image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=900&q=85" },
    { name: "Interlaken", country: "Switzerland", tag: "Christmas escape", description: "A three-day Swiss getaway with snowy peaks, festive lights, scenic mountain trains, and local winter treats.", image: "https://raw.githubusercontent.com/thejaswis/travlzi/feature/modern-travlzi-landing/Interlaken/IMG4.JPG", detailsUrl: "interlaken.html" },
    { name: "Inverness", country: "Scotland", tag: "Calm & relaxed", description: "A gentle Highland escape of riverside walks, misty scenery, historic streets and an unhurried pace.", image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/Inverness.jpg/960px-Inverness.jpg", detailsUrl: "inverness.html" }
  ]
};

let content = fallbackContent;
const byId = id => document.getElementById(id);
const safeText = value => String(value ?? "");

function setContactLinks() {
  const number = safeText(content.whatsappNumber).replace(/\D/g, "");
  const email = safeText(content.email).trim();
  const whatsappLink = byId("contact-whatsapp");
  const emailLink = byId("contact-email-link");
  const hint = byId("contact-hint");
  if (!whatsappLink || !emailLink || !hint) return;
  if (number) {
    whatsappLink.href = "https://wa.me/" + number + "?text=" + encodeURIComponent("Hi Travlzi! I'd love help planning a trip.");
    whatsappLink.target = "_blank";
    whatsappLink.rel = "noopener noreferrer";
  } else {
    whatsappLink.href = "https://wa.me/";
    hint.textContent = "Add your WhatsApp number in content.json to activate direct chat. Use country code, digits only.";
  }
  if (email) {
    emailLink.href = "mailto:" + email;
    emailLink.textContent = "Or send an email ↗";
  } else {
    emailLink.href = "mailto:supporttravlzi@amazon.com";
  }
  if (number && email) hint.textContent = "We'd love to hear what kind of trip you're dreaming of.";
  else if (number && !email) hint.textContent = "WhatsApp is ready. Add an email in content.json if you'd like to offer email contact too.";
}

function renderDestinations() {
  const grid = byId("destination-grid");
  grid.replaceChildren();
  const featuredNames = ["Kerala", "Tokyo", "Bali", "Kyoto", "Swiss Alps"];
  const featured = featuredNames.map(name => (content.destinations || []).find(d => d.name === name)).filter(Boolean);
  featured.forEach((destination) => {
    const card = document.createElement("a");
    card.className = "destination-orbit-card";
    const slug = safeText(destination.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    card.href = "destination.html?destination=" + encodeURIComponent(slug);
    card.setAttribute("aria-label", "Explore " + safeText(destination.name));
    const image = document.createElement("img");
    image.className = "destination-orbit-image";
    image.src = destination.image || fallbackContent.destinations[0].image;
    image.alt = safeText(destination.name) + " travel inspiration";
    image.loading = "lazy";
    image.onerror = () => {
      image.onerror = null;
      image.src = "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80";
    };
    const shade = document.createElement("span");
    shade.className = "destination-orbit-shade";
    const label = document.createElement("span");
    label.className = "destination-orbit-label";
    label.innerHTML = "<strong></strong><small></small>";
    label.querySelector("strong").textContent = safeText(destination.name);
    label.querySelector("small").textContent = safeText(destination.country);
    const arrow = document.createElement("span");
    arrow.className = "destination-orbit-arrow";
    arrow.textContent = "↗";
    card.append(image, shade, label, arrow);
    grid.append(card);
  });
}

const HERO_FALLBACK_IMAGE = "https://images.unsplash.com/photo-1500530850857-b586d89ba3ee?auto=format&fit=crop&w=2200&q=85";
let heroSlideTimer = null;
function initHeroSlideshow(pageContent) {
  const front = byId("hero-image");
  const back = byId("hero-image-next");
  if (!front || !back) return;
  if (heroSlideTimer) window.clearInterval(heroSlideTimer);
  const imageList = (pageContent.destinations || fallbackContent.destinations || [])
    .map(item => item && item.image)
    .filter(url => typeof url === "string" && /^https:\/\/images\.unsplash\.com\//.test(url));
  const slides = [...new Set([HERO_FALLBACK_IMAGE, ...imageList])];
  front.src = HERO_FALLBACK_IMAGE;
  front.classList.remove("is-hidden");
  front.classList.add("is-visible");
  back.classList.remove("is-visible");
  back.classList.add("is-hidden");
  let current = 0;
  let showingFront = true;
  let busy = false;
  const showNext = () => {
    if (busy || slides.length < 2 || document.hidden) return;
    busy = true;
    let attempts = 0;
    const trySlide = () => {
      current = (current + 1) % slides.length;
      const url = slides[current];
      const preload = new Image();
      preload.onload = () => {
        const incoming = showingFront ? back : front;
        const outgoing = showingFront ? front : back;
        incoming.src = url;
        incoming.classList.remove("is-hidden");
        incoming.classList.add("is-visible");
        outgoing.classList.remove("is-visible");
        outgoing.classList.add("is-hidden");
        showingFront = !showingFront;
        busy = false;
      };
      preload.onerror = () => {
        attempts += 1;
        if (attempts >= slides.length - 1) { busy = false; return; }
        trySlide();
      };
      preload.src = url;
    };
    trySlide();
  };
  heroSlideTimer = window.setInterval(showNext, 7000);
}

function applyContent() {
  const heroTitle = safeText(content.heroTitle || fallbackContent.heroTitle);
  const splitAt = heroTitle.indexOf(". ");
  const escapeTitle = value => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  byId("hero-title").innerHTML = splitAt >= 0
    ? escapeTitle(heroTitle.slice(0, splitAt + 1)) + "<br><em>" + escapeTitle(heroTitle.slice(splitAt + 2)) + "</em>"
    : escapeTitle(heroTitle);
  byId("hero-subtitle").textContent = safeText(content.heroSubtitle || fallbackContent.heroSubtitle);
  initHeroSlideshow(content);

  byId("approach-image").src = content.approachImage || fallbackContent.approachImage;
  byId("founder-name").textContent = safeText(content.founderName || fallbackContent.founderName) + ".";
  byId("founder-bio").textContent = safeText(content.founderBio || fallbackContent.founderBio);
  byId("year").textContent = new Date().getFullYear();
  renderDestinations();
  setContactLinks();
}

async function loadContent() {
  try {
    const response = await fetch("content.json", { cache: "no-store" });
    if (response.ok) content = { ...fallbackContent, ...(await response.json()) };
  } catch (error) {
    console.info("Using built-in Travlzi content until content.json is available.");
  }
  applyContent();
}

// Shared responsive navigation and account state are handled by auth-nav.js.

const launcher = byId("chat-launcher");
const panel = byId("chat-panel");
function toggleChat(force) {
  const shouldOpen = typeof force === "boolean" ? force : panel.hidden;
  panel.hidden = !shouldOpen;
  launcher.setAttribute("aria-expanded", String(shouldOpen));
  if (shouldOpen) byId("chat-input").focus();
}
launcher.addEventListener("click", () => toggleChat());
byId("chat-close").addEventListener("click", () => toggleChat(false));

function addMessage(text, who) {
  const message = document.createElement("div");
  message.className = who === "user" ? "user-message" : "bot-message";
  // Make WhatsApp URLs in bot replies clickable without interpreting arbitrary HTML.
    const whatsappUrlPattern = /https:\/\/wa\.me\/[^\s]+/g;
  let lastIndex = 0;
  for (const match of text.matchAll(whatsappUrlPattern)) {
    const url = match[0];
    message.append(document.createTextNode(text.slice(lastIndex, match.index)));
    const link = document.createElement("a");
    link.href = url;
    link.textContent = "Open WhatsApp chat ↗";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    message.append(link);
    lastIndex = match.index + url.length;
  }
  message.append(document.createTextNode(text.slice(lastIndex)));
  byId("chat-messages").append(message);
  byId("chat-messages").scrollTop = byId("chat-messages").scrollHeight;
}

function replyTo(message) {
  const text = message.toLowerCase();
  if (/destination|where|ideas|suggest|place/.test(text)) {
    const names = (content.destinations || []).map(d => d.name).filter(Boolean);
    return "Here are a few places to start dreaming about: " + names.join(", ") + ". Tell us your dates, budget, and travel style and we can help shape a plan around you.";
  }
  if (/how|work|experience|personal|plan/.test(text)) {
    return "We start with what matters to you: your dates, budget, interests, and pace. Travlzi focuses on personal itineraries, practical destination insights, and better-value options. Tap “Let's talk on WhatsApp” to reach the team.";
  }
  if (/price|cost|budget|deal|cheap/.test(text)) {
    const number = safeText(content.whatsappNumber).replace(/\D/g, "");
    const link = number ? " https://wa.me/" + number + "?text=" + encodeURIComponent("Hi Travlzi! I'd love help planning a trip.") : "";
    return "A good-value trip depends on your dates, starting city, and travel style. Share your rough budget and destination with the Travlzi team on WhatsApp so your options can be tailored to you." + link;
  }
  if (/whatsapp|human|person|contact|team|book|booking/.test(text)) {
    const number = safeText(content.whatsappNumber).replace(/\D/g, "");
    if (number) return "Absolutely! Message the Travlzi team on WhatsApp: https://wa.me/" + number + "?text=" + encodeURIComponent("Hi Travlzi! I'd love help planning a trip.");
    return "Happy to connect you with the Travlzi team! The WhatsApp number still needs to be added to content.json. Once it is, the contact button will open a ready-to-send message.";
  }
  return "That sounds exciting! I’m a simple starter helper, so I can share basic planning guidance but can’t check live prices or make bookings. Try asking for destination ideas, budget tips, or how planning works — or message the Travlzi team for personal help.";
}

function sendChatMessage(text) {
  const cleaned = text.trim();
  if (!cleaned) return;
  addMessage(cleaned, "user");
  addMessage(replyTo(cleaned), "bot");
}
byId("chat-form").addEventListener("submit", event => {
  event.preventDefault();
  const input = byId("chat-input");
  sendChatMessage(input.value);
  input.value = "";
});
byId("chat-quick-replies").addEventListener("click", event => {
  const button = event.target.closest("button[data-message]");
  if (button) sendChatMessage(button.dataset.message);
});


loadContent();