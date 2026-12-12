const $ = (id) => document.getElementById(id);
const ui = {
  search: $("searchBox"), category: $("categoryDropdown"), sort: $("sortDropdown"),
  guests: $("guestInput"), cards: $("cardsContainer"), noResults: $("noResults"),
  error: $("errorMessage"), summary: $("selectedSummary"), count: $("selectedCount"),
  menus: $("selectedList"), desserts: $("selectedDessertList"), total: $("selectedTotal"),
  clear: $("clearSelectedBtn"), dessertGrid: $("dessertGrid"), dessertBadge: $("dessertTotalBadge")
};

let packages = [];
const selectedMenus = new Set();
const cutItems = new Set();
const selectedDesserts = new Set();

const dessertMenu = [
  ["Hot Gulab Jamun with Ice Cream", 60], ["Rasmalai", 75],
  ["Moong Dal Halwa", 70], ["Kesar Pista Kulfi", 65],
  ["Chocolate Brownie with Hot Fudge", 90], ["Fresh Fruit Custard", 55],
  ["Gajar Ka Halwa", 75], ["Shahi Tukda", 80],
  ["Jalebi with Rabri", 85], ["Mango Ice Cream", 50],
  ["Tiramisu Cup", 95], ["Kaju Katli Platter", 110]
];

async function loadData() {
  try {
    const response = await fetch("catering.json");
    if (!response.ok) throw new Error("Could not fetch data");
    packages = await response.json();
    showDesserts();
    updatePage();
  } catch {
    ui.error.textContent = "Sorry, data could not be loaded. Please run the page using Live Server.";
    ui.error.classList.remove("hidden");
  }
}

const keyOf = (pkg, item) => `${pkg.packageName}||${item}`;
const guests = () => {
  const value = Math.floor(Number(ui.guests.value));
  return value >= 1 ? value : 100;
};
const itemPrice = (pkg, index) => {
  const base = Math.floor(pkg.pricePerPlate / pkg.itemsIncluded.length);
  return base + (index < pkg.pricePerPlate % pkg.itemsIncluded.length ? 1 : 0);
};
const packagePrice = (pkg) => pkg.itemsIncluded.reduce(
  (total, item, index) => total + (cutItems.has(keyOf(pkg, item)) ? 0 : itemPrice(pkg, index)), 0
);
const dessertPrice = () => [...selectedDesserts].reduce(
  (total, name) => total + dessertMenu.find(([dessert]) => dessert === name)[1], 0
);
const findPackage = (name) => packages.find((pkg) => pkg.packageName === name);

function showDesserts() {
  ui.dessertGrid.innerHTML = dessertMenu.map(([name, price]) => `
    <label class="dessert-item${selectedDesserts.has(name) ? " selected" : ""}">
      <input type="checkbox" class="dessert-checkbox" data-dessert="${name}" ${selectedDesserts.has(name) ? "checked" : ""}>
      <span class="dessert-name">${name}</span>
      <span class="dessert-price">+ Rs ${price}</span>
    </label>
  `).join("");
  ui.dessertBadge.textContent = `Desserts: Rs ${dessertPrice()} / plate`;
}

function buildCard(pkg) {
  const veg = pkg.category === "Veg";
  const selected = selectedMenus.has(pkg.packageName);
  const kept = pkg.itemsIncluded.filter((item) => !cutItems.has(keyOf(pkg, item))).length;
  const priceNote = kept < pkg.itemsIncluded.length ? `(${kept}/${pkg.itemsIncluded.length})` : "";
  const items = pkg.itemsIncluded.map((item, index) => {
    const key = keyOf(pkg, item);
    const cut = cutItems.has(key);
    return `<li class="${cut ? "cut-item" : ""}">
      <label class="item-row">
        <input type="checkbox" class="item-checkbox" data-key="${key}" ${cut ? "" : "checked"}>
        <span class="item-name">${item}</span><span class="item-price">Rs ${itemPrice(pkg, index)}</span>
      </label>
    </li>`;
  }).join("");

  return `<article class="card${veg ? "" : " nonveg-card"}${selected ? " selected" : ""}"
    data-name="${pkg.packageName}" data-price="${packagePrice(pkg)}" data-min="${pkg.minimumGuests}">
    <div class="card-top"><h2>${pkg.packageName}</h2><div class="card-badges">
      <span class="category-badge ${veg ? "veg-badge" : "nonveg-badge"}">${pkg.category}</span>
      <span class="cuisine-badge">${pkg.cuisine}</span>
    </div></div>
    <div class="card-stats">
      <div class="stat-box"><span class="stat-label">Price per Plate <span class="price-note">${priceNote}</span></span><strong class="stat-value price-value">Rs ${packagePrice(pkg)}</strong></div>
      <div class="stat-box"><span class="stat-label">Minimum Guests</span><strong class="stat-value">${pkg.minimumGuests}</strong></div>
    </div>
    <ul class="items-list">${items}</ul><p class="cost-box"></p>
    <div class="card-footer">
      <label class="select-menu-box"><input type="checkbox" class="select-menu-checkbox" ${selected ? "checked" : ""}><span>Select this menu</span></label>
      <p class="card-hint">Click to see items | Double-click for ${guests()} guests cost</p>
    </div>
  </article>`;
}

function section(title, subtitle, list, type, image, alt) {
  if (!list.length) return "";
  return `<section class="menu-section"><div class="section-banner ${type}-banner">
    <img src="images/${image}" alt="${alt}" class="section-thumb"><div>
      <h2 class="section-heading">${title} (${list.length})</h2><p class="section-subtitle">${subtitle}</p>
    </div></div><div class="cards-grid">${list.map(buildCard).join("")}</div></section>`;
}

function showCards(list) {
  ui.noResults.classList.toggle("hidden", list.length !== 0);
  if (!list.length) {
    ui.cards.innerHTML = "";
    return;
  }
  if (ui.sort.value === "default" || ui.category.value !== "all") {
    ui.cards.innerHTML =
      section("Veg Packages", "Traditional vegetarian feasts and regional thalis",
        list.filter((pkg) => pkg.category === "Veg"), "veg", "veg-feast.jpg", "Vegetarian thali feast") +
      section("Non-Veg Packages", "Mughlai kebabs, biryanis, coastal seafood, and grills",
        list.filter((pkg) => pkg.category === "Non-Veg"), "nonveg", "nonveg-feast.jpg", "Non-veg tandoori and biryani platter");
  } else {
    ui.cards.innerHTML = `<div class="cards-grid">${list.map(buildCard).join("")}</div>`;
  }
}

function updatePage() {
  const text = ui.search.value.toLowerCase().trim();
  let list = packages.filter((pkg) =>
    (pkg.packageName.toLowerCase().includes(text) || pkg.cuisine.toLowerCase().includes(text)) &&
    (ui.category.value === "all" || pkg.category === ui.category.value)
  );
  if (ui.sort.value === "price") list = [...list].sort((a, b) => packagePrice(a) - packagePrice(b));
  if (ui.sort.value === "guests") list = [...list].sort((a, b) => a.minimumGuests - b.minimumGuests);
  showCards(list);
}

function renderCost(card) {
  const menuPrice = Number(card.dataset.price);
  const dessert = dessertPrice();
  const count = guests();
  const cost = (menuPrice + dessert) * count;
  let message = `Cost for ${count} guests: Rs ${cost.toLocaleString("en-IN")}`;
  if (dessert) message += `<br><span class="cost-breakdown">Menu: Rs ${menuPrice} + Desserts: Rs ${dessert} per plate</span>`;
  if (count < Number(card.dataset.min)) message += `<br><span class="warning">Minimum guests for this package is ${card.dataset.min}</span>`;
  card.querySelector(".cost-box").innerHTML = message;
  card.querySelector(".cost-box").style.display = "block";
}

function refreshCosts() {
  document.querySelectorAll(".card").forEach((card) => {
    if (card.querySelector(".cost-box").style.display === "block") renderCost(card);
  });
}

function updateCard(card) {
  const pkg = findPackage(card.dataset.name);
  if (!pkg) return;
  const price = packagePrice(pkg);
  const kept = pkg.itemsIncluded.filter((item) => !cutItems.has(keyOf(pkg, item))).length;
  card.dataset.price = price;
  card.querySelector(".price-value").textContent = `Rs ${price}`;
  card.querySelector(".price-note").textContent = kept < pkg.itemsIncluded.length ? `(${kept}/${pkg.itemsIncluded.length})` : "";
}

function updateSummary() {
  if (!selectedMenus.size && !selectedDesserts.size) {
    ui.summary.classList.add("hidden");
    return;
  }
  const menuNames = packages.filter((pkg) => selectedMenus.has(pkg.packageName)).map((pkg) =>
    `${pkg.packageName} (Rs ${packagePrice(pkg)})`
  );
  const menuTotal = packages.reduce((sum, pkg) =>
    sum + (selectedMenus.has(pkg.packageName) ? packagePrice(pkg) : 0), 0
  );
  const dessertTotal = dessertPrice();
  const count = guests();
  const totalPerPlate = menuTotal + dessertTotal;
  ui.count.textContent = `Selection Summary (${selectedMenus.size} menus, ${selectedDesserts.size} desserts)`;
  ui.menus.textContent = menuNames.length ? `Menus: ${menuNames.join("  |  ")}` : "Menus: None selected";
  ui.desserts.textContent = `Desserts: ${[...selectedDesserts].join(", ")} (Rs ${dessertTotal}/plate)`;
  ui.desserts.classList.toggle("hidden", !selectedDesserts.size);
  ui.total.textContent = `Combined per plate: Rs ${totalPerPlate}  |  Cost for ${count} guests: Rs ${(totalPerPlate * count).toLocaleString("en-IN")}`;
  ui.summary.classList.remove("hidden");
}

ui.dessertGrid.addEventListener("change", (event) => {
  if (!event.target.matches(".dessert-checkbox")) return;
  const name = event.target.dataset.dessert;
  event.target.closest(".dessert-item").classList.toggle("selected", event.target.checked);
  event.target.checked ? selectedDesserts.add(name) : selectedDesserts.delete(name);
  ui.dessertBadge.textContent = `Desserts: Rs ${dessertPrice()} / plate`;
  refreshCosts();
  updateSummary();
});

ui.cards.addEventListener("change", (event) => {
  const checkbox = event.target;
  if (checkbox.matches(".item-checkbox")) {
    checkbox.checked ? cutItems.delete(checkbox.dataset.key) : cutItems.add(checkbox.dataset.key);
    checkbox.closest("li").classList.toggle("cut-item", !checkbox.checked);
    updateCard(checkbox.closest(".card"));
  } else if (checkbox.matches(".select-menu-checkbox")) {
    const card = checkbox.closest(".card");
    checkbox.checked ? selectedMenus.add(card.dataset.name) : selectedMenus.delete(card.dataset.name);
    card.classList.toggle("selected", checkbox.checked);
  } else return;
  refreshCosts();
  updateSummary();
});

ui.cards.addEventListener("click", (event) => {
  if (event.target.closest(".items-list, .select-menu-box")) return;
  const card = event.target.closest(".card");
  if (!card) return;
  const list = card.querySelector(".items-list");
  list.style.display = list.style.display === "block" ? "none" : "block";
});

ui.cards.addEventListener("dblclick", (event) => {
  if (event.target.closest(".items-list, .select-menu-box")) return;
  const card = event.target.closest(".card");
  if (!card) return;
  renderCost(card);
  card.querySelector(".items-list").style.display = "block";
});

ui.search.addEventListener("input", updatePage);
ui.sort.addEventListener("change", updatePage);
ui.category.addEventListener("change", updatePage);
ui.guests.addEventListener("input", () => {
  const count = guests();
  document.querySelectorAll(".card-hint").forEach((hint) =>
    hint.textContent = `Click to see items | Double-click for ${count} guests cost`
  );
  refreshCosts();
  updateSummary();
});
ui.clear.addEventListener("click", () => {
  selectedMenus.clear();
  selectedDesserts.clear();
  showDesserts();
  updateSummary();
  refreshCosts();
  updatePage();
});

loadData();
