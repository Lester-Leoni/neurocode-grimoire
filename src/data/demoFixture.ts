import type { Curse, GrimoireFile } from "../types/grimoire";

/**
 * Built-in cursed legacy project for Demo Mode. Works offline with no LLM call.
 * Severities sum to 16, so the starting Vitality is 100 - 16 * 4 = 36.
 */
export const DEMO_FILES: readonly GrimoireFile[] = [
  {
    id: "file-auth",
    name: "auth.js",
    content: `const ADMIN_TOKEN = "s3cr3t-admin-token-2014";

function login(username, password) {
  const user = findUser(username);
  if (user && user.password == password) {
    return { ok: true, token: ADMIN_TOKEN };
  }
  return { ok: false };
}

module.exports = { login };
`,
  },
  {
    id: "file-cart",
    name: "cart.js",
    content: `import { formatPrice } from "./utils.js";

const cartItems = [];

export function addItem(item) {
  cartItems.push(item);
}

export function totalLabel() {
  let total = 0;
  for (let i = 0; i < cartItems.length - 1; i++) {
    total += cartItems[i].price;
  }
  return formatPrice(total);
}
`,
  },
  {
    id: "file-legacy-api",
    name: "legacyApi.js",
    content: `const { formatPrice } = require("./utils");

function parseLegacyXml(xml) {
  return xml.replace(/<[^>]+>/g, "");
}

function fetchOrders(userId, done) {
  var xhr = new XMLHttpRequest();
  xhr.open("GET", "/api/orders?user=" + userId);
  xhr.onload = function () {
    var orders = JSON.parse(xhr.responseText);
    orders.forEach(function (order) {
      order.label = formatPrice(order.total);
    });
    done(orders);
  };
  xhr.send();
}

module.exports = { fetchOrders };
`,
  },
  {
    id: "file-utils",
    name: "utils.js",
    content: `export function formatPrice(amount) {
  return "$" + amount.toFixed(2);
}

export function slugify(text) {
  return text.toLowerCase().replace(/ /g, "-");
}
`,
  },
];

export const DEMO_CURSES: readonly Curse[] = [
  {
    id: "curse-auth-token",
    fileId: "file-auth",
    type: "vulnerability",
    severity: 5,
    title: "Hardcoded admin token",
    explanation:
      "The admin token is written into the source. Anyone who reads the repository gets admin access, and rotating the token requires a code change.",
    patch: {
      before: `const ADMIN_TOKEN = "s3cr3t-admin-token-2014";

return { ok: true, token: ADMIN_TOKEN };`,
      after: `const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

return { ok: true, token: ADMIN_TOKEN };`,
    },
  },
  {
    id: "curse-cart-last-item",
    fileId: "file-cart",
    type: "bug",
    severity: 3,
    title: "Last cart item is never counted",
    explanation:
      "The loop stops at cartItems.length - 1, so the final item is skipped and the total is too low.",
    patch: {
      before: `for (let i = 0; i < cartItems.length - 1; i++) {`,
      after: `for (let i = 0; i < cartItems.length; i++) {`,
    },
  },
  {
    id: "curse-cart-global-state",
    fileId: "file-cart",
    type: "antipattern",
    severity: 1,
    title: "Mutable module-level cart",
    explanation:
      "Cart state lives in a shared module variable. Every caller mutates the same array, which makes tests and multiple carts hard to isolate.",
    patch: {
      before: `const cartItems = [];

export function addItem(item) {
  cartItems.push(item);
}`,
      after: `export function createCart() {
  const items = [];
  return {
    items,
    add(item) {
      items.push(item);
    },
  };
}`,
    },
  },
  {
    id: "curse-legacy-xml",
    fileId: "file-legacy-api",
    type: "dead_code",
    severity: 1,
    title: "Unused XML parser",
    explanation:
      "parseLegacyXml is defined but never called anywhere in the project. It only adds maintenance cost.",
    patch: {
      before: `function parseLegacyXml(xml) {
  return xml.replace(/<[^>]+>/g, "");
}

`,
      after: ``,
    },
  },
  {
    id: "curse-legacy-callbacks",
    fileId: "file-legacy-api",
    type: "antipattern",
    severity: 2,
    title: "Callback style with var and XHR",
    explanation:
      "The function uses var, XMLHttpRequest callbacks, and an unguarded JSON.parse. A failed request throws inside the callback and the caller never receives an error.",
    patch: {
      before: `function fetchOrders(userId, done) {
  var xhr = new XMLHttpRequest();
  xhr.onload = function () {
    var orders = JSON.parse(xhr.responseText);`,
      after: `async function fetchOrders(userId) {
  const response = await fetch("/api/orders?user=" + encodeURIComponent(userId));
  if (!response.ok) throw new Error("Orders request failed");
  const orders = await response.json();`,
    },
  },
  {
    id: "curse-utils-format-price",
    fileId: "file-utils",
    type: "bug",
    severity: 4,
    title: "formatPrice crashes or returns NaN on bad input",
    explanation:
      "amount.toFixed throws when amount is undefined or a string, which breaks the whole screen. Cart totals and order labels both depend on this function.",
    patch: {
      before: `export function formatPrice(amount) {
  return "$" + amount.toFixed(2);
}`,
      after: `export function formatPrice(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "$0.00";
  return "$" + value.toFixed(2);
}`,
    },
  },
];
