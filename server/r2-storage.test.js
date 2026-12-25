import test from "node:test";
import assert from "node:assert/strict";
import { Readable, Writable } from "node:stream";
import { brotliDecompressSync } from "node:zlib";
import sharp from "sharp";
import { createR2Storage } from "./r2-storage.js";

const config = {
  R2_ACCOUNT_ID: "a".repeat(32),
  R2_BUCKET: "studio-private",
  R2_ACCESS_KEY_ID: "test",
  R2_SECRET_ACCESS_KEY: "test-secret",
};

const id =
  "12345678-1234-4234-8234-123456789abc/12345678-1234-4234-8234-123456789def";

test("R2 compresses losslessly when under 500 KB and restores identical bytes on GET", async () => {
  let stored,
    puts = 0;

  const fake = async (url, options) => {
    assert.match(url, /studio-private\/.*\.br$/);
    if (options.method === "PUT") {
      puts++;
      const chunks = [];
      for await (const c of options.body) chunks.push(c);
      stored = Buffer.concat(chunks);
      return new Response(null, { status: 200 });
    }
    if (!stored) return new Response(null, { status: 404 });
    return new Response(stored);
  };

  const files = createR2Storage(config, {}, fake);
  const path = files.pathFor(id, "image/jpeg");

  const original = await sharp({
    create: { width: 400, height: 300, channels: 3, background: { r: 120, g: 80, b: 200 } },
  })
    .jpeg({ quality: 95 })
    .toBuffer();

  await files.write(
    path,
    Readable.from([original]),
    original.length,
    5 * 1024 * 1024,
    "image/jpeg",
  );

  // Small image stays 100% bit-identical when decompressed
  assert.deepEqual(brotliDecompressSync(stored), original);
  assert.ok(stored.length <= 500 * 1024);

  const chunks = [],
    headers = {};
  const res = new Writable({
    write(c, e, cb) {
      chunks.push(c);
      cb();
    },
  });
  res.type = (m) => (headers.type = m);
  res.set = (k, v) => (headers[k] = v);
  res.attachment = (n) => (headers.name = n);

  await files.serve(
    {},
    res,
    { path, mime: "image/jpeg", name: "photo.jpg" },
    true,
  );

  assert.deepEqual(Buffer.concat(chunks), original);
  assert.equal(puts, 1);
});

test("optimizes large multi-megabyte photos down to <= 500 KB automatically", async () => {
  let stored;
  const fake = async (url, options) => {
    if (options.method === "PUT") {
      const chunks = [];
      for await (const c of options.body) chunks.push(c);
      stored = Buffer.concat(chunks);
      return new Response(null, { status: 200 });
    }
    return new Response(stored);
  };

  const files = createR2Storage(config, {}, fake);
  const path = files.pathFor(id, "image/jpeg");

  // Generate a high-resolution noisy image larger than 500 KB
  const { randomBytes } = await import("node:crypto");
  const largePhoto = await sharp(randomBytes(1600 * 1200 * 3), {
    raw: { width: 1600, height: 1200, channels: 3 },
  })
    .jpeg({ quality: 100 })
    .toBuffer();

  assert.ok(largePhoto.length > 500 * 1024);

  await files.write(
    path,
    Readable.from([largePhoto]),
    largePhoto.length,
    20 * 1024 * 1024,
    "image/jpeg",
  );

  assert.ok(stored.length <= 500 * 1024);
  const restored = brotliDecompressSync(stored);
  const meta = await sharp(restored).metadata();
  assert.ok(meta.width > 0 && meta.height > 0);
  assert.equal(Math.round((meta.width / meta.height) * 100), Math.round((1600 / 1200) * 100));
});