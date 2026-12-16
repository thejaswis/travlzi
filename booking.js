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


  async function renderIdProofUpload(bookingId, travellerNames) {
    const panel = $("id-proof-panel");
    const list = $("id-proof-upload-list");
    panel.hidden = false;
    list.replaceChildren();
    travellerNames.forEach((travellerName, index) => {
      const row = document.createElement("div");
      row.className = "id-proof-row";
      const heading = document.createElement("strong");
      heading.textContent = "Traveller " + (index + 1) + " · " + travellerName;
      const type = document.createElement("select");
      type.setAttribute("aria-label", "ID document type for " + travellerName);
      [
        ["passport", "Passport"],
        ["driving-licence", "Driving licence"],
        ["voter-id", "Voter ID"],
        ["other-photo-id", "Other government-issued photo ID"]
      ].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        type.append(option);
      });
      const fileLabel = document.createElement("label");
      fileLabel.className = "id-proof-file-label";
      fileLabel.textContent = "Choose file (PDF, JPG or PNG · max 5 MB)";
      const file = document.createElement("input");
      file.type = "file";
      file.accept = "application/pdf,image/jpeg,image/png";
      fileLabel.append(file);
      const upload = document.createElement("button");
      upload.type = "button";
      upload.className = "button button-outline id-proof-upload-button";
      upload.textContent = "Upload securely";
      const status = document.createElement("small");
      status.className = "id-proof-row-status";
      upload.addEventListener("click", async () => {
        const selected = file.files && file.files[0];
        if (!$("id-proof-consent").checked) {
          $("id-proof-status").textContent = "Please provide consent before uploading any ID document.";
          $("id-proof-consent").focus();
          return;
        }
        if (!selected) { status.textContent = "Choose a document first."; return; }
        if (selected.size < 1 || selected.size > 5 * 1024 * 1024) {
          status.textContent = "The file must be smaller than 5 MB.";
          return;
        }
        if (!["application/pdf","image/jpeg","image/png"].includes(selected.type)) {
          status.textContent = "Only PDF, JPG and PNG files are accepted.";
          return;
        }
        upload.disabled = true;
        status.textContent = "Preparing secure upload…";
        try {
          const headers = {"Authorization":"Bearer " + token(),"Content-Type":"application/json"};
          const startResponse = await fetch(API + "/api/bookings/" + encodeURIComponent(bookingId) + "/id-upload-url", {
            method:"POST", headers,
            body:JSON.stringify({travellerIndex:index,documentType:type.value,contentType:selected.type,fileSize:selected.size,consentAccepted:true})
          });
          const start = await startResponse.json().catch(() => ({}));
          if (!startResponse.ok) throw new Error(start.error || "Could not prepare the upload.");
          status.textContent = "Uploading privately…";
          const putResponse = await fetch(start.uploadUrl, {
            method:"PUT", headers:{"Content-Type":selected.type}, body:selected
          });
          if (!putResponse.ok) throw new Error("The secure file upload did not complete. Please retry.");
          const completeResponse = await fetch(API + "/api/bookings/" + encodeURIComponent(bookingId) + "/id-proof-complete", {
            method:"POST", headers,
            body:JSON.stringify({documentId:start.documentId})
          });
          const complete = await completeResponse.json().catch(() => ({}));
          if (!completeResponse.ok) throw new Error(complete.error || "The document could not be verified as uploaded.");
          status.textContent = "Uploaded securely · " + complete.status;
          file.value = "";
          type.disabled = true;
          file.disabled = true;
          upload.textContent = "Uploaded";
        } catch (error) {
          status.textContent = error.message || "Upload failed. Please try again.";
          upload.disabled = false;
        }
      });
      row.append(heading, type, fileLabel, upload, status);
      list.append(row);
    });
  }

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
    if (values.adultsOnlyConfirmed !== "on") {
      $("booking-status").textContent = "This group trip is for adults aged 18 and over. Please confirm every traveller meets this requirement.";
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
          adultsOnlyConfirmed:values.adultsOnlyConfirmed === "on",
          termsVersion:"pondicherry-2026-12"
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || data.message || "We couldn't submit your request. Please try again.");
      $("booking-reference").textContent = data.booking.reference;
      $("booking-success-detail").textContent = "Status: request received. Package subtotal: " + money(data.booking.packageSubtotalInr) + ". Applicable taxes and the final amount will be confirmed before payment. No payment has been taken.";
      form.hidden = true;
      $("booking-success").hidden = false;
      renderIdProofUpload(data.booking.bookingId, names);
      $("booking-success").scrollIntoView({behavior:"smooth",block:"start"});
    } catch (error) {
      $("booking-status").textContent = error.message || "We couldn't submit your request. Please try again.";
      submit.disabled = false;
      submit.textContent = "Send booking request";
    }
  });
})();