(() => {
  "use strict";
  const API = "https://fpaaenz7i5.execute-api.ap-south-1.amazonaws.com";
  const $ = id => document.getElementById(id);
  const token = () => sessionStorage.getItem("travlzi.accessToken") || "";
  const bookings = [];
  let nextCursor = null;
  let pageNumber = 0;
  $("year").textContent = new Date().getFullYear();

  function message(text, error = false) {
    const node = $("admin-message");
    node.textContent = text;
    node.classList.toggle("is-error", error);
    node.hidden = false;
  }
  function money(amount, currency = "INR") {
    if (!Number.isFinite(Number(amount))) return "—";
    return new Intl.NumberFormat("en-IN", {style:"currency",currency,maximumFractionDigits:0}).format(Number(amount));
  }
  function dateLabel(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", {dateStyle:"medium",timeStyle:"short"}).format(date);
  }
  function textCell(value, className) {
    const node = document.createElement("td");
    node.textContent = value || "—";
    if (className) node.className = className;
    return node;
  }
  function badge(value) {
    const span = document.createElement("span");
    span.className = "admin-badge " + String(value || "unknown").toLowerCase().replace(/[^a-z0-9-]/g, "-");
    span.textContent = value || "Unknown";
    return span;
  }
  async function loadPage(reset = false) {
    if (reset) {
      bookings.length = 0;
      nextCursor = null;
      pageNumber = 0;
    }
    $("load-more").disabled = true;
    $("result-note").textContent = "Loading booking records…";
    const query = nextCursor ? "?cursor=" + encodeURIComponent(nextCursor) : "";
    const response = await fetch(API + "/api/admin/bookings" + query, {
      headers: {Authorization:"Bearer " + token(), "Cache-Control":"no-store"}
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) throw new Error("Your session has expired. Sign in again to continue.");
      if (response.status === 403) throw new Error("Your account is signed in, but it is not in the TravlziAdmins group. Ask an authorised administrator to grant access.");
      throw new Error(data.error || "Could not load booking records.");
    }
    (data.bookings || []).forEach(item => bookings.push(item));
    nextCursor = data.nextCursor || null;
    pageNumber += 1;
    $("admin-content").hidden = false;
    $("admin-message").hidden = true;
    $("load-more").disabled = !nextCursor;
    $("page-note").textContent = "Loaded " + bookings.length + " booking(s) · " + pageNumber + " page(s)";
    $("export-bookings").disabled = bookings.length === 0;
    render();
  }
  function render() {
    const query = $("booking-search").value.trim().toLowerCase();
    const status = $("booking-status-filter").value;
    const filtered = bookings.filter(item => {
      const searchable = [item.reference,item.fullName,item.email,item.phone,item.tripTitle,item.tripCode].join(" ").toLowerCase();
      return (!query || searchable.includes(query)) && (!status || item.status === status);
    });
    $("metric-total").textContent = String(bookings.length);
    $("metric-requested").textContent = String(bookings.filter(item => item.status === "REQUESTED").length);
    $("metric-confirmed").textContent = String(bookings.filter(item => item.status === "CONFIRMED").length);
    $("metric-proofs").textContent = String(bookings.filter(item => item.idProofStatus === "RECEIVED").length);
    $("result-note").textContent = filtered.length + " matching booking(s) from " + bookings.length + " loaded. Search and filters apply to loaded pages.";
    const body = $("booking-rows");
    body.replaceChildren();
    if (!filtered.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 8;
      cell.className = "admin-empty";
      cell.textContent = bookings.length ? "No loaded bookings match those filters." : "No booking requests found yet.";
      row.append(cell);
      body.append(row);
      return;
    }
    filtered.forEach(item => {
      const row = document.createElement("tr");
      const person = document.createElement("td");
      const name = document.createElement("strong");
      name.textContent = item.fullName || "Unnamed traveller";
      const contact = document.createElement("small");
      contact.textContent = [item.email,item.phone].filter(Boolean).join(" · ");
      const reference = document.createElement("small");
      reference.textContent = item.reference || "";
      person.append(name,contact,reference);
      row.append(person);
      row.append(textCell((item.tripTitle || item.tripCode || "Trip") + (item.departureLabel ? " · " + item.departureLabel : "")));
      row.append(textCell(String(item.travellerCount || 0)));
      const statusCell = document.createElement("td"); statusCell.append(badge(item.status)); row.append(statusCell);
      const proofCell = document.createElement("td");
      const proof = badge(item.idProofStatus);
      proofCell.append(proof);
      const proofCount = document.createElement("small");
      proofCount.textContent = item.idProofCount ? item.idProofCount + " file record(s)" : "No upload record";
      proofCell.append(proofCount);
      row.append(proofCell);
      row.append(textCell(money(item.packageSubtotalInr,item.currency)));
      row.append(textCell(dateLabel(item.createdAt)));
      const detailCell = document.createElement("td");
      const details = document.createElement("details");
      const summary = document.createElement("summary"); summary.textContent = "View";
      const detail = document.createElement("div"); detail.className = "admin-detail";
      [
        ["Booking reference",item.reference],
        ["Email",item.email],
        ["Phone",item.phone],
        ["Traveller names",(item.travellerNames || []).join(", ")],
        ["Tax status",item.taxStatus],
        ["Adults-only confirmation",item.adultsOnlyConfirmed ? "Confirmed" : "Not recorded"]
      ].forEach(([label,value]) => {
        const line = document.createElement("p");
        const strong = document.createElement("strong"); strong.textContent = label + ": ";
        line.append(strong,document.createTextNode(value || "—"));
        detail.append(line);
      });
      details.append(summary,detail); detailCell.append(details); row.append(detailCell);
      body.append(row);
    });
  }
  function csvEscape(value) {
    let text = value == null ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g,'""') + '"';
  }
  function exportCsv() {
    const columns = ["reference","tripTitle","departureLabel","fullName","email","phone","travellerCount","travellerNames","status","idProofStatus","idProofCount","packageSubtotalInr","currency","taxStatus","createdAt"];
    const rows = [columns.join(",")];
    bookings.forEach(item => rows.push(columns.map(key => csvEscape(key === "travellerNames" ? (item.travellerNames || []).join("; ") : item[key])).join(",")));
    const blob = new Blob(["\uFEFF" + rows.join("\r\n")], {type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "travlzi-bookings-" + new Date().toISOString().slice(0,10) + ".csv";
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }

  $("booking-search").addEventListener("input", render);
  $("booking-status-filter").addEventListener("change", render);
  $("refresh-bookings").addEventListener("click", () => loadPage(true).catch(error => message(error.message,true)));
  $("load-more").addEventListener("click", () => loadPage(false).catch(error => message(error.message,true)));
  $("export-bookings").addEventListener("click", exportCsv);

  if (!token()) {
    message("Please sign in with your Travlzi administrator account first.", true);
    const link = document.createElement("a");
    link.href = "account.html?returnTo=" + encodeURIComponent("admin.html");
    link.className = "admin-signin-link";
    link.textContent = "Go to Travlzi sign in";
    $("admin-message").append(document.createTextNode(" "),link);
    return;
  }
  loadPage(true).catch(error => message(error.message,true));
})();
