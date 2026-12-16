(() => {
  "use strict";
  // The public Cognito app-client ID is loaded from the API configuration endpoint.
  const REGION = "ap-south-1";
  let USER_POOL_CLIENT_ID = "";
  const API_BASE_URL = "https://fpaaenz7i5.execute-api.ap-south-1.amazonaws.com";
  const $ = id => document.getElementById(id);
  const storage = window.sessionStorage;
  const forms = ["signup-form","signin-form","verify-form","forgot-form","reset-form"];
  let pendingEmail = "";

  $("year").textContent = new Date().getFullYear();
  let configured = false;

  function status(message, error = false) {
    const node = $("account-status");
    node.textContent = message;
    node.classList.toggle("error", error);
  }
  function bindSubmit(formId, handler) {
    $(formId).addEventListener("submit", event => {
      event.preventDefault();
      const form=event.currentTarget;
      if(form.dataset.busy==="true")return;
      const button=form.querySelector('button[type="submit"]');
      const original=button?.textContent||"Continue";
      form.dataset.busy="true";
      if(button){button.disabled=true;button.textContent="Please wait…";}
      Promise.resolve(handler(event)).catch(error=>status(error.message||"Please try again.",true)).finally(()=>{
        form.dataset.busy="false";
        if(button){button.disabled=false;button.textContent=original;}
      });
    });
  }
  function showForm(id) {
    forms.forEach(formId => { $(formId).hidden = formId !== id; });
    $("auth-view").hidden = false;
    $("profile-view").hidden = true;
    $("verify-start").hidden = id === "verify-form" || id === "reset-form";
    const switcher = $("account-mode-toggle");
    if (switcher) {
      const simpleMode = id === "signup-form" || id === "signin-form";
      switcher.hidden = !simpleMode;
      switcher.textContent = id === "signin-form" ? "New to Travlzi? Create an account" : "Already have an account? Sign in";
    }
  }
  async function cognito(target, payload) {
    const response = await fetch("https://cognito-idp." + REGION + ".amazonaws.com/", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-amz-json-1.1",
        "X-Amz-Target": "AWSCognitoIdentityProviderService." + target
      },
      body: JSON.stringify({ ClientId: USER_POOL_CLIENT_ID, ...payload })
    });
    const data = await response.json();
    if (!response.ok) {
      const code=String(data.__type||"").split("#").pop();
      const friendly={
        UsernameExistsException:"An account with this email already exists. Try signing in instead.",
        UserNotConfirmedException:"Please verify your email before signing in. You can request a new code.",
        NotAuthorizedException:"The email or password is incorrect, or the session has expired.",
        CodeMismatchException:"That verification code doesn't match. Check it and try again.",
        ExpiredCodeException:"That code has expired. Request a fresh code and try again.",
        InvalidPasswordException:"Use at least 10 characters with uppercase, lowercase and a number.",
        LimitExceededException:"Too many attempts. Please wait a little before trying again.",
        TooManyRequestsException:"A few too many requests were made. Please wait and try again."
      };
      const error=new Error(friendly[code]||data.message||"Account request failed. Please try again.");
      error.code=code;
      throw error;
    }
    return data;
  }
  function formValues(form) {
    return Object.fromEntries(new FormData(form).entries());
  }
  function accessToken() { return storage.getItem("travlzi.accessToken") || ""; }
  async function api(path, method = "GET", body) {
    const response = await fetch(API_BASE_URL + path, {
      method,
      headers: {
        "Authorization": "Bearer " + accessToken(),
        ...(body ? { "Content-Type": "application/json" } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || data.error || "Could not complete that request.");
    return data;
  }
  function saveSession(result) {
    const tokens = result.AuthenticationResult || {};
    if (!tokens.AccessToken) throw new Error("Sign-in did not return an access token.");
    storage.setItem("travlzi.accessToken", tokens.AccessToken);
    if (tokens.IdToken) storage.setItem("travlzi.idToken", tokens.IdToken);
    if (tokens.RefreshToken) storage.setItem("travlzi.refreshToken", tokens.RefreshToken);
  }
  function clearSession() {
    ["travlzi.accessToken","travlzi.idToken","travlzi.refreshToken"].forEach(key => storage.removeItem(key));
  }
  function showProfile() {
    $("auth-view").hidden = true;
    $("profile-view").hidden = false;
    status("");
    loadProfile();
    loadTrips();
    window.dispatchEvent(new CustomEvent("travlzi:auth-changed"));
  }
  async function loadProfile() {
    try {
      const result = await api("/api/profile");
      $("profile-form").elements.displayName.value = result.profile?.displayName || "";
    } catch (error) { status(error.message, true); }
  }
  async function loadTrips() {
    try {
      const result = await api("/api/trips");
      const list = $("trip-list");
      list.replaceChildren();
      if (!result.trips?.length) {
        const empty = document.createElement("p");
        empty.className = "muted";
        empty.textContent = "No saved trips yet. Add your first one above.";
        list.append(empty);
        return;
      }
      result.trips.forEach(trip => {
        const card = document.createElement("article");
        card.className = "trip-item";
        const title = document.createElement("strong");
        title.textContent = trip.title || "Saved trip";
        const note = document.createElement("p");
        note.textContent = trip.data?.note || "Saved to your Travlzi account.";
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Delete trip";
        remove.addEventListener("click", async () => {
          try { await api("/api/trips/" + encodeURIComponent(trip.tripId), "DELETE"); loadTrips(); }
          catch (error) { status(error.message, true); }
        });
        card.append(title, note, remove);
        list.append(card);
      });
    } catch (error) { status(error.message, true); }
  }

  $("account-mode-toggle").addEventListener("click", () => {
    const showingSignIn = !$("signin-form").hidden;
    showForm(showingSignIn ? "signup-form" : "signin-form");
    status("");
  });
  bindSubmit("signup-form", async event => {
    event.preventDefault();
    if (!configured) return status("Account setup is being prepared. Please try again after Travlzi's AWS deployment.", true);
    const values = formValues(event.currentTarget);
    try {
      if(values.password!==values.confirmPassword)throw new Error("Your passwords don't match. Please check them.");
      await cognito("SignUp", {
        Username: values.email.trim().toLowerCase(),
        Password: values.password,
        UserAttributes: [
          { Name: "email", Value: values.email.trim().toLowerCase() },
          { Name: "name", Value: values.name.trim() }
        ]
      });
      pendingEmail = values.email.trim().toLowerCase();
      showForm("verify-form");
      $("verify-form").elements.email.value = pendingEmail;
      status("Account created. Check your inbox for the verification code.");
    } catch (error) { status(error.message, true); }
  });
  bindSubmit("verify-form", async event => {
    event.preventDefault();
    const values = formValues(event.currentTarget);
    try {
      await cognito("ConfirmSignUp", {
        Username: values.email.trim().toLowerCase(),
        ConfirmationCode: values.code.trim()
      });
      pendingEmail = values.email.trim().toLowerCase();
      showForm("signin-form");
      $("signin-form").elements.email.value = pendingEmail;
      status("Email verified! You can now sign in.");
    } catch (error) { status(error.message, true); }
  });
  $("verify-start").addEventListener("click", () => {
    const email = $("signin-form").elements.email.value.trim() ||
      $("signup-form").elements.email.value.trim() ||
      $("forgot-form").elements.email.value.trim();
    showForm("verify-form");
    $("verify-form").elements.email.value = email;
    status("Enter the sign-up confirmation code. If you need another, select Send a new code.");
  });
  $("resend-code").addEventListener("click", async () => {
    const email = $("verify-form").elements.email.value.trim().toLowerCase();
    try {
      await cognito("ResendConfirmationCode", { Username: email });
      status("A new verification code has been sent.");
    } catch (error) { status(error.message, true); }
  });
  bindSubmit("signin-form", async event => {
    event.preventDefault();
    if (!configured) return status("Account setup is being prepared. Please try again after Travlzi's AWS deployment.", true);
    const values = formValues(event.currentTarget);
    try {
      const result = await cognito("InitiateAuth", {
        AuthFlow: "USER_PASSWORD_AUTH",
        AuthParameters: {
          USERNAME: values.email.trim().toLowerCase(),
          PASSWORD: values.password
        }
      });
      if (result.ChallengeName) throw new Error("This account needs an additional verification step. Contact Travlzi support.");
      saveSession(result);
      const returnTo = new URLSearchParams(window.location.search).get("returnTo");
      if (returnTo) {
        const target = new URL(returnTo, window.location.origin);
        if (target.origin === window.location.origin && target.pathname.startsWith("/") && !target.pathname.startsWith("//")) {
          window.location.replace(target.pathname + target.search + target.hash);
          return;
        }
      }
      showProfile();
    } catch (error) {
      if(error.code==="UserNotConfirmedException"){
        pendingEmail=values.email.trim().toLowerCase();
        showForm("verify-form");
        $("verify-form").elements.email.value=pendingEmail;
        status("Please verify your email. You can enter the code or request a new one.",true);
      }else status(error.message, true);
    }
  });
  $("forgot-start").addEventListener("click", () => {
    showForm("forgot-form");
    $("forgot-form").elements.email.value = $("signin-form").elements.email.value;
    status("");
  });
  bindSubmit("forgot-form", async event => {
    event.preventDefault();
    const email = event.currentTarget.elements.email.value.trim().toLowerCase();
    try {
      await cognito("ForgotPassword", { Username: email });
      pendingEmail = email;
      showForm("reset-form");
      $("reset-form").elements.email.value = email;
      status("Password reset code sent. Check your email.");
    } catch (error) { status(error.message, true); }
  });
  bindSubmit("reset-form", async event => {
    event.preventDefault();
    const values = formValues(event.currentTarget);
    try {
      await cognito("ConfirmForgotPassword", {
        Username: values.email.trim().toLowerCase(),
        ConfirmationCode: values.code.trim(),
        Password: values.password
      });
      showForm("signin-form");
      $("signin-form").elements.email.value = values.email.trim().toLowerCase();
      status("Password updated. Sign in with your new password.");
    } catch (error) { status(error.message, true); }
  });
  bindSubmit("profile-form", async event => {
    event.preventDefault();
    try {
      await api("/api/profile", "PUT", { displayName: event.currentTarget.elements.displayName.value });
      status("Profile saved.");
      window.dispatchEvent(new CustomEvent("travlzi:auth-changed"));
    } catch (error) { status(error.message, true); }
  });
  bindSubmit("save-trip-form", async event => {
    event.preventDefault();
    const form=event.currentTarget;
    const values = formValues(form);
    try {
      await api("/api/trips", "POST", {
        title: values.title.trim(),
        data: { note: values.note.trim() }
      });
      form.reset();
      status("Trip saved to your account.");
      loadTrips();
    } catch (error) { status(error.message, true); }
  });
  $("refresh-trips").addEventListener("click", loadTrips);
  $("signout-button").addEventListener("click", () => {
    clearSession();
    window.dispatchEvent(new CustomEvent("travlzi:auth-changed",{detail:{signedOut:true}}));
    showForm("signin-form");
    status("You have signed out.");
  });

  window.addEventListener("travlzi:auth-changed", event => {
    if (event.detail?.signedOut) {
      showForm("signin-form");
      status("You have signed out.");
    }
  });
  async function loadAuthConfig() {
    try {
      const response = await fetch(API_BASE_URL + "/api/auth/config", { cache: "no-store" });
      if (!response.ok) throw new Error("Account configuration is unavailable.");
      const data = await response.json();
      if (typeof data.clientId !== "string" || !data.clientId) throw new Error("Account configuration is incomplete.");
      USER_POOL_CLIENT_ID = data.clientId;
      configured = true;
      if (accessToken()) showProfile();
      else showForm("signup-form");
    } catch (error) {
      status("Account service is temporarily unavailable. Please try again later.", true);
      showForm("signup-form");
    }
  }
  loadAuthConfig();
})();
