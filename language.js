(() => {
  const route = window.location.pathname.split("/").pop();
  const isHome = route === "" || route === "index.html" || route === "index-en.html";
  if (!isHome) return;

  const requested = new URLSearchParams(window.location.search).get("lang");
  const english = requested === "en"
    || (!requested && !navigator.language.toLowerCase().startsWith("de"));
  const destination = english ? "index-en.html?lang=en" : "index.html?lang=de";
  const current = `${route || "index.html"}${window.location.search}`;

  if (current !== destination) window.location.replace(destination);
})();
