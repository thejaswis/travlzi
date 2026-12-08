(() => {
  const form = document.getElementById("homepage-trip-search");
  if (!form) return;
  const start = document.getElementById("home-start-date");
  const end = document.getElementById("home-end-date");
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  start.min = localToday;
  end.min = localToday;
  start.addEventListener("change", () => { end.min = start.value || localToday; if (end.value && start.value && end.value < start.value) end.value = ""; });
  form.addEventListener("submit", event => {
    if ((start.value && !end.value) || (!start.value && end.value)) {
      event.preventDefault();
      alert("Please choose both a start and end date, or leave both open for now.");
      (start.value ? end : start).focus();
      return;
    }
    if (start.value && end.value && end.value < start.value) {
      event.preventDefault();
      alert("Your end date must be on or after your start date.");
      end.focus();
    }
  });
})();
