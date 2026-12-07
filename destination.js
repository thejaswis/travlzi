(() => {
  const params = new URLSearchParams(window.location.search);
  const destination = String(params.get("destination") || "").trim();
  if (!destination) {
    window.location.replace("destinations.html");
    return;
  }
  // Keep the selected destination in the URL and open the planner-led experience.
  window.location.replace("planner.html?destination=" + encodeURIComponent(destination));
})();
