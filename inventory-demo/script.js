const initialState = {
  products: [
    { id: "milk", name: "Milk", unit: "cartons", quantity: 12, lowAt: 2, role: "Product and ingredient" },
    { id: "ice-cream", name: "Ice cream", unit: "tubs", quantity: 10, lowAt: 1, role: "Product and ingredient" }
  ],
  recipes: [],
  schedules: [],
  movements: [
    {
      kind: "sale",
      title: "Example checkout sale",
      details: "8 milk cartons and 4 ice-cream tubs sold.",
      changes: { milk: -8, "ice-cream": -4 }
    },
    {
      kind: "delivery",
      title: "Example delivery received",
      details: "10 milk cartons and 15 ice-cream tubs received.",
      changes: { milk: 10, "ice-cream": 15 }
    },
    {
      kind: "adjustment",
      title: "Example stock count adjustment",
      details: "Ice cream counted at 10 tubs; a 6-tub adjustment reconciles the recorded activity.",
      changes: { "ice-cream": -6 }
    }
  ]
};

const state = JSON.parse(JSON.stringify(initialState));
const saleCart = [];
const titles = {
  overview: "Overview",
  checkout: "Checkout",
  inventory: "Products",
  recipes: "Recipes",
  schedule: "Count schedule",
  reports: "Reports"
};
const pageTitle = document.querySelector("#page-title");
const liveMessage = document.querySelector("#live-message");

function productById(id) {
  return state.products.find((product) => product.id === id);
}

function formatQuantity(quantity, unit) {
  const singular = { cartons: "carton", tubs: "tub" }[unit] || unit;
  return `${quantity} ${Math.abs(quantity) === 1 ? singular : unit}`;
}

function stockStatus(product) {
  if (product.quantity <= 0) {
    return { label: "Out of stock", className: "badge-out" };
  }
  if (product.quantity <= product.lowAt) {
    return { label: "Low stock", className: "badge-low" };
  }
  return { label: "In stock", className: "badge-good" };
}

function announce(message) {
  liveMessage.textContent = "";
  window.requestAnimationFrame(() => {
    liveMessage.textContent = message;
  });
}

function makeCell(text, className) {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) {
    cell.className = className;
  }
  return cell;
}

function makeStatusBadge(product) {
  const status = stockStatus(product);
  const badge = document.createElement("span");
  badge.className = `badge ${status.className}`;
  badge.textContent = status.label;
  return badge;
}

function makeStockRow(product, includeType) {
  const row = document.createElement("tr");
  const name = document.createElement("td");
  const nameText = document.createElement("span");
  nameText.className = "product-name";
  nameText.textContent = product.name;
  name.append(nameText);

  row.append(name);

  if (includeType) {
    row.append(makeCell(product.role));
  }
  row.append(makeCell(formatQuantity(product.quantity, product.unit), "quantity"), makeCell(formatQuantity(product.lowAt, product.unit)));

  const statusCell = document.createElement("td");
  statusCell.append(makeStatusBadge(product));
  row.append(statusCell);

  return row;
}

function renderStock() {
  const overviewBody = document.querySelector("#overview-stock");
  const inventoryBody = document.querySelector("#inventory-rows");
  const reportBody = document.querySelector("#report-stock");
  const query = document.querySelector("#product-search").value.trim().toLowerCase();
  const products = state.products.filter((product) => product.name.toLowerCase().includes(query));
  const lowCount = state.products.filter((product) => product.quantity <= product.lowAt).length;

  overviewBody.replaceChildren(...state.products.map((product) => makeStockRow(product, false)));
  inventoryBody.replaceChildren(...products.map((product) => makeStockRow(product, true)));
  reportBody.replaceChildren(...state.products.map((product) => makeStockRow(product, false)));
  document.querySelector("#inventory-empty").hidden = products.length > 0;
  document.querySelector("#overview-clear").hidden = lowCount > 0;
  document.querySelector("#summary-products").textContent = String(state.products.length);
  document.querySelector("#summary-low-stock").textContent = String(lowCount);
  document.querySelector("#summary-recipes").textContent = String(state.recipes.length);
}

function changeStock(changes, movement) {
  for (const [productId, amount] of Object.entries(changes)) {
    const product = productById(productId);
    if (!product || product.quantity + amount < 0) {
      return false;
    }
  }

  for (const [productId, amount] of Object.entries(changes)) {
    productById(productId).quantity += amount;
  }
  state.movements.unshift({ ...movement, changes });
  render();
  return true;
}

function movementText(changes) {
  return Object.entries(changes).map(([id, amount]) => {
    const product = productById(id);
    const sign = amount > 0 ? "+" : "";
    return `${product.name} ${sign}${formatQuantity(amount, product.unit)}`;
  }).join("; ");
}

function renderMovements() {
  const list = document.querySelector("#overview-activity");
  const table = document.querySelector("#report-movements");
  const movements = state.movements.slice(0, 5);
  list.replaceChildren();
  table.replaceChildren();
  document.querySelector("#movements-empty").hidden = state.movements.length > 0;

  for (const movement of movements) {
    const item = document.createElement("li");
    const mark = document.createElement("span");
    mark.className = "activity-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = movement.kind === "sale" ? "−" : movement.kind === "adjustment" ? "=" : "+";
    const content = document.createElement("span");
    const title = document.createElement("span");
    title.className = "activity-title";
    title.textContent = movement.title;
    const detail = document.createElement("span");
    detail.className = "activity-detail";
    detail.textContent = movement.details;
    content.append(title, detail);
    item.append(mark, content);
    list.append(item);

    const row = document.createElement("tr");
    row.append(makeCell(movement.title), makeCell(movement.details), makeCell(movementText(movement.changes)));
    table.append(row);
  }
}

function populateIngredientSelects() {
  for (const selectId of ["ingredient-one", "ingredient-two"]) {
    const select = document.querySelector(`#${selectId}`);
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = selectId === "ingredient-one" ? "Choose an ingredient" : "No second ingredient";
    select.replaceChildren(placeholder);

    for (const product of state.products) {
      const option = document.createElement("option");
      option.value = product.id;
      option.textContent = `${product.name} (${product.unit})`;
      select.append(option);
    }
  }
}

function renderRecipes() {
  const recipeList = document.querySelector("#recipe-list");
  const empty = document.querySelector("#recipes-empty");
  recipeList.replaceChildren();
  empty.hidden = state.recipes.length > 0;

  for (const recipe of state.recipes) {
    const entry = document.createElement("div");
    entry.className = "recipe-entry";
    const description = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = recipe.name;
    const ingredients = document.createElement("p");
    ingredients.textContent = recipe.ingredients.map((ingredient) => {
      const product = productById(ingredient.productId);
      return `${ingredient.quantity} ${product.unit} ${product.name}`;
    }).join(" + ");
    description.append(name, ingredients);

    const button = document.createElement("button");
    button.className = "button button-secondary";
    button.type = "button";
    button.textContent = "Add to sale";
    button.addEventListener("click", () => addToSale("recipe", recipe.id));
    entry.append(description, button);
    recipeList.append(entry);
  }
}

function cartChanges(lines) {
  const changes = {};
  for (const line of lines) {
    if (line.type === "product") {
      changes[line.id] = (changes[line.id] || 0) - line.quantity;
      continue;
    }

    const recipe = state.recipes.find((item) => item.id === line.id);
    if (!recipe) {
      continue;
    }
    for (const ingredient of recipe.ingredients) {
      changes[ingredient.productId] = (changes[ingredient.productId] || 0) - ingredient.quantity * line.quantity;
    }
  }
  return changes;
}

function canCompleteCart(lines) {
  return Object.entries(cartChanges(lines)).every(([id, amount]) => {
    const product = productById(id);
    return product && product.quantity + amount >= 0;
  });
}

function addToSale(type, id) {
  const existing = saleCart.find((line) => line.type === type && line.id === id);
  const candidate = saleCart.map((line) => ({ ...line }));
  const candidateLine = candidate.find((line) => line.type === type && line.id === id);
  if (candidateLine) {
    candidateLine.quantity += 1;
  } else {
    candidate.push({ type, id, quantity: 1 });
  }

  if (!canCompleteCart(candidate)) {
    announce("There is not enough stock to add another item to this sale.");
    return;
  }

  if (existing) {
    existing.quantity += 1;
  } else {
    saleCart.push({ type, id, quantity: 1 });
  }
  renderCheckout();
  announce("Added to the current sale.");
}

function updateSaleQuantity(type, id, amount) {
  const line = saleCart.find((item) => item.type === type && item.id === id);
  if (!line) {
    return;
  }
  const candidate = saleCart.map((item) => ({ ...item }));
  const candidateLine = candidate.find((item) => item.type === type && item.id === id);
  candidateLine.quantity += amount;

  if (candidateLine.quantity <= 0) {
    saleCart.splice(saleCart.indexOf(line), 1);
  } else if (canCompleteCart(candidate)) {
    line.quantity = candidateLine.quantity;
  } else {
    announce("There is not enough stock for that quantity.");
    return;
  }

  renderCheckout();
}

function cartLineLabel(line) {
  if (line.type === "product") {
    const product = productById(line.id);
    return `${product.name} (${product.unit})`;
  }
  const recipe = state.recipes.find((item) => item.id === line.id);
  return recipe ? recipe.name : "Menu item";
}

function renderCheckout() {
  const productList = document.querySelector("#checkout-products");
  const recipeList = document.querySelector("#checkout-recipes");
  const cartList = document.querySelector("#sale-cart");
  const recipesEmpty = document.querySelector("#checkout-recipes-empty");
  const cartEmpty = document.querySelector("#cart-empty");
  productList.replaceChildren();
  recipeList.replaceChildren();
  cartList.replaceChildren();

  for (const product of state.products) {
    const button = document.createElement("button");
    button.className = "checkout-item";
    button.type = "button";
    button.disabled = product.quantity <= 0 || !canCompleteCart([...saleCart, { type: "product", id: product.id, quantity: 1 }]);
    const name = document.createElement("span");
    name.className = "checkout-item-name";
    name.textContent = product.name;
    const stock = document.createElement("span");
    stock.className = "checkout-item-stock";
    stock.textContent = `${formatQuantity(product.quantity, product.unit)} available`;
    const action = document.createElement("span");
    action.className = "checkout-item-action";
    action.textContent = "Add to sale +";
    button.append(name, stock, action);
    button.addEventListener("click", () => addToSale("product", product.id));
    productList.append(button);
  }

  recipesEmpty.hidden = state.recipes.length > 0;
  for (const recipe of state.recipes) {
    const button = document.createElement("button");
    button.className = "checkout-item";
    button.type = "button";
    button.disabled = !canCompleteCart([...saleCart, { type: "recipe", id: recipe.id, quantity: 1 }]);
    const name = document.createElement("span");
    name.className = "checkout-item-name";
    name.textContent = recipe.name;
    const ingredients = document.createElement("span");
    ingredients.className = "checkout-item-stock";
    ingredients.textContent = recipe.ingredients.map((ingredient) => {
      const product = productById(ingredient.productId);
      return `${formatQuantity(ingredient.quantity, product.unit)} ${product.name}`;
    }).join(" + ");
    const action = document.createElement("span");
    action.className = "checkout-item-action";
    action.textContent = "Add to sale +";
    button.append(name, ingredients, action);
    button.addEventListener("click", () => addToSale("recipe", recipe.id));
    recipeList.append(button);
  }

  cartEmpty.hidden = saleCart.length > 0;
  for (const line of saleCart) {
    const entry = document.createElement("div");
    entry.className = "cart-line";
    const description = document.createElement("span");
    description.className = "cart-line-name";
    description.textContent = cartLineLabel(line);
    const controls = document.createElement("div");
    controls.className = "quantity-controls";
    const decrease = document.createElement("button");
    decrease.className = "quantity-button";
    decrease.type = "button";
    decrease.textContent = "−";
    decrease.setAttribute("aria-label", `Remove one ${cartLineLabel(line)} from sale`);
    decrease.addEventListener("click", () => updateSaleQuantity(line.type, line.id, -1));
    const quantity = document.createElement("span");
    quantity.textContent = String(line.quantity);
    const increase = document.createElement("button");
    increase.className = "quantity-button";
    increase.type = "button";
    increase.textContent = "+";
    increase.setAttribute("aria-label", `Add one ${cartLineLabel(line)} to sale`);
    increase.addEventListener("click", () => updateSaleQuantity(line.type, line.id, 1));
    controls.append(decrease, quantity, increase);
    entry.append(description, controls);
    cartList.append(entry);
  }

  document.querySelector("#complete-sale").disabled = saleCart.length === 0;
  document.querySelector("#clear-sale").disabled = saleCart.length === 0;
}

function completeSale() {
  if (saleCart.length === 0) {
    return;
  }

  const changes = cartChanges(saleCart);
  if (!canCompleteCart(saleCart)) {
    announce("Sale not completed because there is not enough stock.");
    return;
  }

  const details = saleCart.map((line) => `${line.quantity} × ${cartLineLabel(line)}`).join(", ");
  const changesSummary = movementText(changes);
  saleCart.length = 0;
  changeStock(changes, {
    kind: "sale",
    title: "Completed in-app sale",
    details: `${details}. Stock used: ${changesSummary}.`
  });
  announce("Sale completed in the demo. Product and ingredient stock has been updated.");
}

function renderSchedules() {
  const list = document.querySelector("#schedule-list");
  const empty = document.querySelector("#schedule-empty");
  list.replaceChildren();
  empty.hidden = state.schedules.length > 0;

  for (const schedule of state.schedules) {
    const entry = document.createElement("div");
    entry.className = "schedule-entry";
    const content = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = schedule.target;
    const detail = document.createElement("p");
    detail.textContent = `Count ${schedule.frequency}`;
    content.append(title, detail);
    entry.append(content);
    list.append(entry);
  }
}

function render() {
  renderStock();
  renderMovements();
  renderRecipes();
  renderSchedules();
  renderCheckout();
}

function openView(viewName) {
  if (!titles[viewName]) {
    return;
  }

  for (const panel of document.querySelectorAll(".view-panel")) {
    panel.hidden = panel.id !== `view-${viewName}`;
  }
  for (const button of document.querySelectorAll(".nav-item")) {
    const active = button.dataset.view === viewName;
    button.classList.toggle("is-active", active);
    if (active) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  }
  pageTitle.textContent = titles[viewName];
}

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => openView(button.dataset.view));
});

document.querySelectorAll("[data-open-view]").forEach((button) => {
  button.addEventListener("click", () => openView(button.dataset.openView));
});

document.querySelector("#product-search").addEventListener("input", renderStock);
document.querySelector("#complete-sale").addEventListener("click", completeSale);
document.querySelector("#clear-sale").addEventListener("click", () => {
  saleCart.length = 0;
  renderCheckout();
  announce("Current sale cleared. Stock was not changed.");
});

document.querySelector("#recipe-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#recipe-name").value.trim();
  const firstProduct = document.querySelector("#ingredient-one").value;
  const secondProduct = document.querySelector("#ingredient-two").value;
  const ingredients = [];

  for (const [productId, inputId] of [
    [firstProduct, "ingredient-one-quantity"],
    [secondProduct, "ingredient-two-quantity"]
  ]) {
    if (!productId) {
      continue;
    }
    const quantity = Number(document.querySelector(`#${inputId}`).value);
    if (Number.isFinite(quantity) && quantity > 0) {
      ingredients.push({ productId, quantity });
    }
  }

  if (!name || ingredients.length === 0) {
    announce("Enter a menu item and at least one ingredient.");
    return;
  }

  state.recipes.push({ id: String(Date.now()), name, ingredients });
  event.currentTarget.reset();
  document.querySelector("#ingredient-one-quantity").value = "1";
  document.querySelector("#ingredient-two-quantity").value = "1";
  render();
  announce(`${name} recipe saved in this demo.`);
});

document.querySelector("#schedule-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const productId = document.querySelector("#schedule-product").value;
  const frequency = document.querySelector("#schedule-frequency").value;
  const product = productById(productId);
  const target = product ? product.name : "All products";
  state.schedules.push({ target, frequency });
  renderSchedules();
  announce(`A ${frequency} stock count was added for ${target}. No reminder will be sent in this demo.`);
});

document.querySelector("#schedule-product").addEventListener("change", (event) => {
  const select = event.currentTarget;
  if (select.options.length && select.value === "") {
    select.options[0].textContent = "All products";
  }
});

document.querySelector("#download-report").addEventListener("click", () => {
  const rows = [
    ["Current inventory"],
    ["Product", "On hand", "Unit", "Low-stock alert", "Status"],
    ...state.products.map((product) => [
      product.name,
      product.quantity,
      product.unit,
      product.lowAt,
      stockStatus(product).label
    ]),
    [],
    ["Stock activity"],
    ["Activity", "Details", "Stock change"],
    ...state.movements.map((movement) => [
      movement.title,
      movement.details,
      movementText(movement.changes)
    ])
  ];
  const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const file = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "inventory-report.csv";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce("Inventory report downloaded as CSV.");
});

document.querySelector("#reset-demo").addEventListener("click", () => {
  state.products = JSON.parse(JSON.stringify(initialState.products));
  state.recipes = [];
  state.schedules = [];
  state.movements = JSON.parse(JSON.stringify(initialState.movements));
  saleCart.length = 0;
  document.querySelector("#product-search").value = "";
  render();
  openView("overview");
  announce("Demo data reset.");
});

const scheduleProduct = document.querySelector("#schedule-product");
const allProductsOption = document.createElement("option");
allProductsOption.value = "";
allProductsOption.textContent = "All products";
scheduleProduct.append(allProductsOption);
for (const product of state.products) {
  const option = document.createElement("option");
  option.value = product.id;
  option.textContent = product.name;
  scheduleProduct.append(option);
}

populateIngredientSelects();
render();
