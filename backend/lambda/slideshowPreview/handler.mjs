'use strict';
console.log("Loading slideshowPreview function");

import { S3Client, ListObjectsV2Command, GetObjectCommand } from "@aws-sdk/client-s3";
import {
  expandPreviewOwner,
  familyOpenPath,
  isPreviewImage,
  objectPublicGETUrl,
  previewHtml,
  previewImageUrl,
  usersOpenPath,
} from "./previewPage.mjs";

const client = new S3Client({});
const PUBLIC_BUCKET = process.env.PUBLIC_BUCKET;
const REGION = process.env.AWS_REGION ?? "us-east-1";

function normalizeParentPrefix(raw) {
  const s = (raw ?? "").trim();
  if (!s) return "";
  return s.endsWith("/") ? s : `${s}/`;
}

function decodePart(value) {
  try {
    return decodeURIComponent(String(value || ""));
  } catch {
    return "";
  }
}

async function listPreviewPhotos(prefix) {
  const photos = [];
  let token;
  do {
    const { Contents, IsTruncated, NextContinuationToken } = await client.send(
      new ListObjectsV2Command({
        Bucket: PUBLIC_BUCKET,
        Prefix: prefix,
        ContinuationToken: token,
      }),
    );
    for (const obj of Contents ?? []) {
      const filename = obj.Key.slice(prefix.length);
      if (!filename || filename.includes("/") || !isPreviewImage(filename)) continue;
      photos.push({
        filename,
        url: objectPublicGETUrl(PUBLIC_BUCKET, REGION, obj.Key),
      });
    }
    token = IsTruncated ? NextContinuationToken : undefined;
  } while (token);
  photos.sort((a, b) => a.filename.localeCompare(b.filename, undefined, { numeric: true, sensitivity: "base" }));
  return photos;
}

async function readManifest(owner, slug) {
  try {
    const response = await client.send(
      new GetObjectCommand({
        Bucket: PUBLIC_BUCKET,
        Key: `shared/${owner}/${slug}/manifest.json`,
      }),
    );
    const text = await response.Body.transformToString();
    const data = JSON.parse(text);
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

function htmlResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*",
    },
    body,
  };
}

export const handler = async (event) => {
  try {
    const album = decodePart(event.pathParameters?.album);
    const owner = expandPreviewOwner(decodePart(event.pathParameters?.owner));
    const slug = decodePart(event.pathParameters?.slug);

    if (album) {
      const parent = normalizeParentPrefix(process.env.PUBLIC_SLIDESHOW_PREFIX);
      const prefix = album === "root" ? parent : `${parent}${album.replace(/\/$/, "")}/`;
      const photos = await listPreviewPhotos(prefix);
      const title = album === "root" ? "Photos (root)" : album;
      return htmlResponse(
        200,
        previewHtml({
          title,
          imageUrl: previewImageUrl(photos),
          openPath: familyOpenPath(album),
        }),
      );
    }

    if (owner && slug) {
      const manifest = await readManifest(owner, slug);
      const photos = await listPreviewPhotos(`shared/${owner}/${slug}/`);
      const title = String(manifest?.title || slug || "Slideshow").trim() || "Slideshow";
      return htmlResponse(
        200,
        previewHtml({
          title,
          imageUrl: previewImageUrl(photos, manifest?.coverPhoto),
          openPath: usersOpenPath(owner, slug),
        }),
      );
    }

    return htmlResponse(404, previewHtml({ title: "Slideshow", imageUrl: "", openPath: "/" }));
  } catch (err) {
    console.error(err);
    return htmlResponse(500, previewHtml({ title: "Slideshow", imageUrl: "", openPath: "/" }));
  }
};
