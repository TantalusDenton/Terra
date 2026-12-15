import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import SiteLink from "../components/site-link";

test("in-site navigation has a native, server-rendered href", () => {
  const anchor = renderToStaticMarkup(createElement(SiteLink, {
    href: "/blockshares/42/citizenship",
    className: "active",
    "aria-current": "page",
  }, "Stockholders"));
  assert.match(anchor, /^<a\b/);
  assert.match(anchor, /href="\/blockshares\/42\/citizenship"/);
  assert.match(anchor, /aria-current="page"/);
  assert.match(anchor, />Stockholders<\/a>$/);
});
