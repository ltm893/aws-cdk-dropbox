import { test } from "node:test";
import assert from "node:assert/strict";
import {
  expandPreviewOwner,
  familyOpenPath,
  previewHtml,
  previewImageUrl,
  usersOpenPath,
} from "./previewPage.mjs";

test("preview HTML uses the slideshow name and first photo", () => {
  const html = previewHtml({
    title: "Christmas2026",
    imageUrl: "https://s3.us-east-1.amazonaws.com/dliv.com-2/shared/owner/christmas2026/one.jpeg",
    openPath: "/?u=owner/christmas2026",
  });
  assert.match(html, /<title>Christmas2026<\/title>/);
  assert.match(html, /property="og:title" content="Christmas2026"/);
  assert.match(html, /property="og:image" content="https:\/\/s3.us-east-1.amazonaws.com\/dliv.com-2\/shared\/owner\/christmas2026\/one.jpeg"/);
  assert.match(html, /location.replace\("\/\?u=owner\/christmas2026"\)/);
});

test("preview HTML escapes the slideshow name", () => {
  const html = previewHtml({
    title: `Bob "on" <DLIV>`,
    imageUrl: "",
    openPath: "/?s=Bob",
  });
  assert.match(html, /Bob &quot;on&quot; &lt;DLIV&gt;/);
  assert.doesNotMatch(html, /og:image/);
});

test("a compact owner id expands back to the slideshow owner", () => {
  assert.equal(expandPreviewOwner("a4a874d8-3041-70ff-13ad-37f9674ffb64"), "a4a874d8-3041-70ff-13ad-37f9674ffb64");
  assert.equal(expandPreviewOwner("pKh02DBBcP8TrTf5Z0_7ZA"), "a4a874d8-3041-70ff-13ad-37f9674ffb64");
});

test("preview open paths keep the slideshow query links", () => {
  assert.equal(familyOpenPath("Lewis Clark"), "/?s=Lewis%20Clark");
  assert.equal(usersOpenPath("abc-123", "reunion"), "/?u=abc-123/reunion");
});

test("a user slideshow preview uses the chosen share photo", () => {
  const photos = [
    { filename: "one.jpeg", url: "https://example.com/one.jpeg" },
    { filename: "two.jpeg", url: "https://example.com/two.jpeg" },
  ];
  assert.equal(previewImageUrl(photos, "two.jpeg"), "https://example.com/two.jpeg");
  assert.equal(previewImageUrl(photos, "missing.jpeg"), "https://example.com/one.jpeg");
  assert.equal(previewImageUrl(photos, ""), "https://example.com/one.jpeg");
  assert.equal(previewImageUrl([], "two.jpeg"), "");
});
