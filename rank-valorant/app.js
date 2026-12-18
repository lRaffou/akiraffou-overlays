// The fragment is visible to the OBS browser, never sent to the Pages server.
const $ = selector => document.querySelector(selector);
const params = new URLSearchParams(location.hash.slice(1));
const site = params.get("site") || "";
const access = params.get("access") || "";
const live = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(site) && /^[a-f0-9]{64}$/.test(access);
const base = "https://akira-valorant-rank." + site + ".workers.dev/api/stats";
let lastGood = 0;
const card = document.querySelector(".overlay");
function label(message) {
  $("#error").textContent = message;
  $("#error").hidden = !message;
}
function picture(selector, link) {
  const img = $(selector);
  const allowed = typeof link === "string" && link.startsWith("https://media.valorant-api.com/");
  img.hidden = !allowed;
  if (allowed && img.src !== link) img.src = link;
  return allowed;
}
function show(data) {
  if (!data || !data.today || typeof data.rank !== "string" || !data.player ||
      !Number.isInteger(data.today.wins) || !Number.isInteger(data.today.losses)) throw new Error("data");
  const rank = $("#rank");
  rank.textContent = data.rank;
  rank.classList.toggle("rank-long", data.rank.length > 9);
  rank.classList.toggle("rank-very-long", data.rank.length > 12);
  $("#rr").textContent = data.rr == null ? "" : data.rr + " RR";
  $("#wins").textContent = data.today.wins;
  $("#losses").textContent = data.today.losses;
  const change = data.lastChange;
  $("#change").textContent = change == null ? "NO DATA" : (change > 0 ? "+" : "") + change + " PTS";
  const recent = data.matches?.[0];
  const state = !recent ? "neutral" : recent.draw ? "draw" : recent.won ? "win" : "loss";
  card.dataset.result = state;
  $("#last-match").className = "last-match " + state;
  $("#rank-fallback").hidden = picture("#rank-icon", data.rankIcon);
  picture("#player-card", data.player.card);
  card.hidden = false;
  lastGood = Date.now();
  label("");
}
async function load() {
  let wait = 60000;
  try {
    const response = await fetch(base, {
      method:"GET", cache:"no-store", credentials:"omit", redirect:"error", referrerPolicy:"no-referrer",
      headers:{Authorization:"Bearer " + access}, signal:AbortSignal.timeout(21000)
    });
    if (!response.ok) throw new Error(response.status === 401 ? "auth" : "network");
    show(await response.json());
  } catch (error) {
    wait = 30000;
    if (!lastGood) label(error.message === "auth" ? "Lien OBS à vérifier" : "Statistiques indisponibles");
    else if (Date.now() - lastGood > 180000) label("Actualisation en attente");
  }
  setTimeout(load, wait);
}
card.hidden = true;
if (live) load();
else label("Classement Valorant · lien OBS requis");
window.addEventListener("hashchange", () => location.reload());
