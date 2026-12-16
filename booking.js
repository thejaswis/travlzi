(() => {
  "use strict";
  const API = "https://fpaaenz7i5.execute-api.ap-south-1.amazonaws.com";
  const $ = id => document.getElementById(id);
  const form = $("booking-form");
  const token = () => sessionStorage.getItem("travlzi.accessToken") || "";
  $("year").textContent = new Date().getFullYear();

  if (new URLSearchParams(location.search).get("trip") !== "pondicherry") {
    location.replace("group-trips.html#pondicherry");
    return;
  }
  if (!token()) {
    const returnTo = location.pathname + location.search;
    location.replace("account.html?returnTo=" + encodeURIComponent(returnTo));
    return;
  }

  const money = value => new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:0}).format(value);
  const count = $("traveller-count");
  function updateSummary() {
    const travellers = Number(count.value);
    $("summary-travellers").textContent = String(travellers);
    $("summary-subtotal").textContent = money(travellers * 22000);
  }
  count.addEventListener("change", updateSummary);
  updateSummary();

  fetch(API + "/api/profile", {headers:{Authorization:"Bearer " + token()}})
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (!data) return;
      if (data.profile?.displayName && !form.elements.fullName.value) form.elements.fullName.value = data.profile.displayName;
      if (data.profile?.email && !form.elements.email.value) form.elements.email.value = data.profile.email;
    }).catch(() => {});

  form.addEventListener("submit", async event => {
    event.preventDefault();
    $("booking-status").textContent = "";
    const submit = $("booking-submit");
    if (submit.disabled) return;
    const values = Object.fromEntries(new FormData(form).entries());
    const travellerCount = Number(values.travellerCount);
    const names = values.travellerNames.split(/\r?\n/).map(name => name.trim()).filter(Boolean);
    if (names.length !== travellerCount) {
      $("booking-status").textContent = "Please enter exactly one full name for each traveller.";
      $("traveller-names").focus();
      return;
    }
    if (!values.termsAccepted) {
      $("booking-status").textContent = "Please accept the Booking Terms & Conditions to continue.";
      return;
    }
    submit.disabled = true;
    submit.textContent = "Sending request…";
    try {
      const response = await fetch(API + "/api/bookings", {
        method:"POST",
        headers:{"Authorization":"Bearer " + token(),"Content-Type":"application/json"},
        body:JSON.stringify({
          tripCode:"pondicherry-jan-group-trip",
          fullName:values.fullName.trim(),
          email:values.email.trim(),
          phone:values.phone.trim(),
          travellerCount,
          travellerNames:names,
          termsAccepted:true,
          termsVersion:"pondicherry-2026-12"
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || data.message || "We couldn't submit your request. Please try again.");
      $("booking-reference").textContent = data.booking.reference;
      $("booking-success-detail").textContent = "Status: request received. Package subtotal: " + money(data.booking.packageSubtotalInr) + ". Applicable taxes and the final amount will be confirmed before payment. No payment has been taken.";
      form.hidden = true;
      $("booking-success").hidden = false;
      $("booking-success").scrollIntoView({behavior:"smooth",block:"start"});
    } catch (error) {
      $("booking-status").textContent = error.message || "We couldn't submit your request. Please try again.";
      submit.disabled = false;
      submit.textContent = "Send booking request";
    }
  });
})();