"use strict";

const axisProducts = "https://www.axis.com/products/";
const relevance = {
  unknown: "Kundförekomsten är okänd. Använd valet som en teknisk startpunkt. En inventering per modell, region och kundsegment behövs för att välja en representativ kamera.",
  family: "Matcha familjen först. Kontrollera sedan generation, objektiv och AXIS OS på en installerad kamera innan du använder modellen som referens.",
  model: "Utgå från den installerade modellens fullständiga beteckning, objektiv och AXIS OS. Använd guiden för att se vad som ändras om du testar med en annan variant."
};
const scenes = {
  dome: { title: "Fast dome", path: "dome-cameras", note: "En fast dome passar när samma utsnitt ska vara synligt under hela testet." },
  bullet: { title: "Bulletkamera", path: "bullet-cameras", note: "En riktad bulletkamera är en kandidat för en passage eller infart. Jämför objektivets bildvinkel med passagens bredd på testavståndet." },
  box: { title: "Boxkamera", path: "box-cameras", note: "En boxkamera med lämplig objektivfattning kan passa när optiken styr testet. Kontrollera att objektivet täcker sensorn och ger rätt utsnitt." },
  ptz: { title: "PTZ-kamera", path: "ptz-cameras", note: "Panorering, tilt och optisk zoom låter dig följa ett objekt. Kontrollera vilken del av scenen som fortfarande syns när du zoomar in." },
  panorama: { title: "Panoramakamera", path: "panoramic-cameras", note: "En panoramakamera ger en bred översikt i samma ögonblick. Kontrollera att ett objekt längst bort fortfarande får tillräckligt många bildpunkter." },
  modular: { title: "Modulär kamera", path: "modular-cameras", note: "Sensorhuvudet kan placeras separat från huvudenheten. Jämför huvudets mått och bildvinkel samt vilken kabellängd installationen medger." },
  thermal: { title: "Värmekamera", path: "thermal-cameras", note: "En värmekamera kan detektera temperaturskillnader i mörker. Om själva temperaturen ska mätas behöver modellen uttryckligen stödja temperaturmätning." }
};
const resolutions = {
  "2": { suffix: "5", width: 1920, height: 1080 },
  "5": { suffix: "7", width: 2592, height: 1944 },
  "8": { suffix: "8", width: 3840, height: 2160 }
};
const optics = {
  "8": { "2": "100–36°", "5": "104–40°", "8": "100–53°" },
  "9": { "2": "100–32°", "5": "104–34°", "8": "103–29°" }
};

function findCandidate({ scene, chip, place, mp, audio }) {
  const type = scenes[scene];
  if (scene !== "dome") {
    return { label: "Föreslagen kameratyp", title: type.title, note: type.note, url: axisProducts + type.path };
  }

  if (chip === "8" && audio === "required") {
    return {
      label: "P32 · ingen träff i urvalet",
      title: "Kraven saknar en match",
      note: "De jämförda P326-modellerna har inte den inbyggda akustiska sensorn i P328. Behåll ARTPEC-8 om kundens plattform styr testet, eller välj ARTPEC-9 för att undersöka P328 med inbyggd sensor.",
      url: axisProducts + "axis-p32-series"
    };
  }

  const resolution = resolutions[mp];
  const series = chip === "8" ? "P326" : audio === "required" ? "P328" : "P327";
  const outside = place === "outside";
  const id = series + resolution.suffix + (outside ? "-LVE" : "-LV");
  const isAcoustic = series === "P328";
  let fieldOfView = optics[chip][mp];
  if (outside && mp === "2") {
    fieldOfView += chip === "8" ? " eller 35–15°" : " eller 29,1–11°";
  }
  const specs = {
    "Plattform": "ARTPEC-" + chip,
    "Miljö": outside ? "Utomhus" : "Inomhus",
    "Videoupplösning": mp + " MP · " + resolution.width + " × " + resolution.height,
    "Horisontell bildvinkel": fieldOfView,
    "Inbyggd akustisk sensor": isAcoustic ? "Ja" : "Nej"
  };
  let note = "En fast dome för bildanalys. P327 är en startkandidat när testet saknar krav på inbyggd akustisk sensor.";
  if (isAcoustic) note = "En fast dome för att testa både bildanalys och händelser från kamerans inbyggda akustiska sensor.";
  if (chip === "8") note = "En tidigare P32-generation för att återskapa ett test på ARTPEC-8. Kontrollera även den installerade kamerans AXIS OS-version.";
  if (outside && mp === "2") note += " Modellen finns med två objektivval. Matcha kundens bildvinkel.";
  return {
    id, label: "Fast dome · teknisk testkandidat", title: "AXIS " + id, note, specs, resolution,
    url: axisProducts + "axis-" + id.toLowerCase() + (chip === "8" ? "/support" : "")
  };
}

function startGuide() {
  const byId = id => document.getElementById(id);
  const form = byId("choices");
  const pin = byId("pin");
  const selected = new Map();
  let current;
  const make = (tag, value) => {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  };

  function pinnedButton() {
    pin.hidden = !current.id;
    pin.disabled = !current.id || selected.has(current.id) || selected.size >= 4;
    pin.textContent = selected.has(current.id) ? "Tillagd i jämförelsen" :
      selected.size >= 4 ? "Jämförelsen är full (4 modeller)" : "Lägg till i jämförelsen";
  }

  function updateResult() {
    const choices = Object.fromEntries(new FormData(form));
    current = findCandidate(choices);
    byId("evidence-note").textContent = relevance[choices.evidence];
    byId("p32").hidden = choices.scene !== "dome";
    byId("result-label").textContent = current.label;
    byId("result-title").textContent = current.title;
    byId("result-note").textContent = current.note;
    const link = byId("source-link");
    link.href = current.url;
    link.textContent = current.id ? "Se modellens specifikationer hos Axis ↗" : "Läs mer hos Axis ↗";
    const specs = byId("specs");
    specs.replaceChildren();
    for (const [name, value] of Object.entries(current.specs || {})) {
      const row = document.createElement("div");
      row.append(make("dt", name), make("dd", value));
      specs.append(row);
    }
    const res = current.resolution;
    byId("pixel-figure").hidden = !res;
    if (res) {
      const pixels = byId("active-pixels");
      pixels.style.width = (100 * res.width / 3840) + "%";
      pixels.style.height = (100 * res.height / 2160) + "%";
      byId("pixel-caption").textContent = res.width + " × " + res.height + " bildpunkter i en referensram på 4K UHD.";
    }
    pinnedButton();
  }

  function updateComparison() {
    const table = byId("compare-table");
    table.replaceChildren();
    const models = Array.from(selected.values());
    byId("compare-wrap").hidden = !models.length;
    pinnedButton();
    if (!models.length) return;
    const header = table.createTHead().insertRow();
    for (const title of ["Egenskap", ...models.map(model => model.id)]) {
      const th = make("th", title);
      th.scope = "col";
      header.append(th);
    }
    const body = table.createTBody();
    function addRow(label) {
      const row = body.insertRow();
      const heading = make("th", label);
      heading.scope = "row";
      row.append(heading);
      return row;
    }
    for (const key of Object.keys(models[0].specs)) {
      const row = addRow(key);
      for (const model of models) row.insertCell().textContent = model.specs[key];
    }
    const links = addRow("Underlag");
    const actions = addRow("Ändra");
    for (const model of models) {
      const link = make("a", "Produktsida ↗");
      link.href = model.url;
      link.setAttribute("aria-label", "Produktsida för " + model.id);
      links.insertCell().append(link);
      const remove = make("button", "Ta bort");
      remove.type = "button";
      remove.setAttribute("aria-label", "Ta bort " + model.id);
      remove.addEventListener("click", () => {
        selected.delete(model.id);
        updateComparison();
        byId("compare-status").textContent = model.id + " togs bort.";
        const next = table.querySelector("button") || (pin.disabled || pin.hidden ? byId("scene") : pin);
        next.focus();
      });
      actions.insertCell().append(remove);
    }
  }

  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("change", updateResult);
  pin.addEventListener("click", () => {
    if (pin.disabled || !current.id) return;
    selected.set(current.id, current);
    updateComparison();
    byId("compare-status").textContent = current.id + " lades till. " + selected.size + " av 4 modeller.";
  });
  updateResult();
  byId("interactive").hidden = false;
}

startGuide();
