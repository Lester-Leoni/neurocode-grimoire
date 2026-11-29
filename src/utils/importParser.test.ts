import { describe, expect, it } from "vitest";
import type { GrimoireFile } from "../types/grimoire";
import { buildImportEdges, extractRelativeSpecifiers } from "./importParser";

function file(id: string, name: string, content = ""): GrimoireFile {
  return { id, name, content };
}

describe("extractRelativeSpecifiers", () => {
  it("finds named, default, namespace, and side-effect imports", () => {
    const source = [
      'import { a, b } from "./a";',
      "import def from './def.js';",
      'import * as ns from "../ns";',
      'import "./side-effect";',
    ].join("\n");
    expect(extractRelativeSpecifiers(source)).toEqual([
      "./a",
      "./def.js",
      "../ns",
      "./side-effect",
    ]);
  });

  it("finds require calls", () => {
    expect(extractRelativeSpecifiers('const x = require("./cart");')).toEqual([
      "./cart",
    ]);
  });

  it("ignores bare package specifiers", () => {
    const source = 'import React from "react";\nconst fs = require("fs");';
    expect(extractRelativeSpecifiers(source)).toEqual([]);
  });
});

describe("buildImportEdges", () => {
  it("links a file to the sibling it imports", () => {
    const auth = file("auth", "auth.js", 'import { cart } from "./cart";');
    const cart = file("cart", "cart.js");
    expect(buildImportEdges([auth, cart])).toEqual([
      { id: "auth->cart", source: "auth", target: "cart" },
    ]);
  });

  it("resolves parent-directory imports from nested files", () => {
    const api = file("api", "routes/legacyApi.js", 'require("../utils");');
    const utils = file("utils", "utils.js");
    expect(buildImportEdges([api, utils])).toEqual([
      { id: "api->utils", source: "api", target: "utils" },
    ]);
  });

  it("resolves directory index files", () => {
    const app = file("app", "app.js", 'import lib from "./lib";');
    const index = file("index", "lib/index.js");
    expect(buildImportEdges([app, index])).toEqual([
      { id: "app->index", source: "app", target: "index" },
    ]);
  });

  it("skips unresolved relative imports", () => {
    const app = file("app", "app.js", 'import x from "./missing";');
    expect(buildImportEdges([app])).toEqual([]);
  });

  it("deduplicates repeated imports and skips self-imports", () => {
    const app = file(
      "app",
      "app.js",
      'import a from "./app"; import b from "./util"; import c from "./util";',
    );
    const util = file("util", "util.js");
    expect(buildImportEdges([app, util])).toEqual([
      { id: "app->util", source: "app", target: "util" },
    ]);
  });
});
