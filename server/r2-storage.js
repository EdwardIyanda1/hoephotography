import { createHash, createHmac } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  brotliCompressSync,
  constants,
  createBrotliDecompress,
  createGunzip,
} from "node:zlib";
import sharp from "sharp";
import { matchesMedia } from "./file-signature.js";

const MAX_COMPRESSED_BYTES = 500 * 1024; // 500 KB hard ceiling in R2
const hash = (value) => createHash("sha256").update(value).digest("hex");
const hmac = (key, value) => createHmac("sha256", key).update(value).digest();
const fail = (status, message) => Object.assign(new Error(message), { status });

const keyFor = (path, ext = ".br") => {
  if (!/^r2:[a-f0-9-]{36}\/[a-f0-9-]{36}$/.test(path))
    throw fail(400, "Invalid R2 image path");
  return path.slice(3) + ext;
};

function wrapBrotli(buffer) {
  return brotliCompressSync(buffer, {
    params: {
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_GENERIC,
      [constants.BROTLI_PARAM_QUALITY]: 6,
    },
  });
}

async function encodeCandidate(
  rawBuffer,
  mime,
  quality,
  lossless = false,
  scale = 1,
) {
  let img = sharp(rawBuffer, { failOn: "error" }).rotate().keepIccProfile();
  if (scale < 1) {
    const meta = await sharp(rawBuffer).metadata();
    if (meta.width && meta.height) {
      img = img.resize({
        width: Math.max(1, Math.round(meta.width * scale)),
        height: Math.max(1, Math.round(meta.height * scale)),
        fit: "inside",
        withoutEnlargement: true,
      });
    }
  }
  if (mime === "image/png") {
    return lossless
      ? img.png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer()
      : img.png({ compressionLevel: 9, palette: true, quality }).toBuffer();
  }
  if (mime === "image/webp") {
    return img
      .webp(lossless ? { lossless: true, effort: 6 } : { quality, effort: 5 })
      .toBuffer();
  }
  return img
    .jpeg({
      quality,
      mozjpeg: true,
      chromaSubsampling: quality >= 90 ? "4:4:4" : "4:2:0",
    })
    .toBuffer();
}

async function compressToTarget(rawBuffer, mime) {
  // Stage 1: Bit-exact lossless Brotli on original bytes (100% identical on restore)
  const exactBr = wrapBrotli(rawBuffer);
  if (exactBr.length <= MAX_COMPRESSED_BYTES) return exactBr;

  // Stage 2: Lossless pixel re-pack (strips heavy EXIF/XMP bloat, keeps ICC color profile)
  const losslessPacked = await encodeCandidate(rawBuffer, mime, 100, true, 1);
  const losslessBr = wrapBrotli(losslessPacked);
  if (losslessBr.length <= MAX_COMPRESSED_BYTES) return losslessBr;

  // Stage 3: Adaptive binary search at 100% native resolution (quality 60..95)
  let low = 60;
  let high = 95;
  let bestBr = null;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidate = await encodeCandidate(rawBuffer, mime, mid, false, 1);
    const wrapped = wrapBrotli(candidate);

    if (wrapped.length <= MAX_COMPRESSED_BYTES) {
      bestBr = wrapped;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  if (bestBr) return bestBr;

  // Stage 4: Progressive resolution scaling if native resolution exceeds 500 KB even at Q60
  for (const scale of [0.85, 0.7, 0.55, 0.4, 0.25]) {
    const candidate = await encodeCandidate(rawBuffer, mime, 75, false, scale);
    const wrapped = wrapBrotli(candidate);
    if (wrapped.length <= MAX_COMPRESSED_BYTES) return wrapped;
  }

  throw fail(
    413,
    "Image is too complex to fit under the 500 KB storage limit",
  );
}

export function createR2Storage(settings, local, fetcher = fetch) {
  let active = 0;

  function configured() {
    if (
      !/^[a-f0-9]{32}$/i.test(settings.R2_ACCOUNT_ID || "") ||
      !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(settings.R2_BUCKET || "") ||
      !settings.R2_ACCESS_KEY_ID ||
      !settings.R2_SECRET_ACCESS_KEY
    )
      throw fail(503, "Configure private R2 image storage on the server");
  }

  async function request(
    method,
    path,
    body,
    payloadHash = hash(""),
    length,
    ext = ".br",
    allowNotFound = false,
  ) {
    configured();
    const host = `${settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
    const uri = `/${settings.R2_BUCKET}/${keyFor(path, ext)}`;
    const date = new Date().toISOString().replace(/[:-]|\.\d{3}/g, ""),
      day = date.slice(0, 8);
    const headers = {
      host,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": date,
    };
    if (method === "PUT") headers["if-none-match"] = "*";
    const names = Object.keys(headers).sort();
    const canonical = [
      method,
      uri,
      "",
      names.map((k) => `${k}:${headers[k]}\n`).join(""),
      names.join(";"),
      payloadHash,
    ].join("\n");
    const scope = `${day}/auto/s3/aws4_request`;
    const signing = hmac(
      hmac(
        hmac(hmac(`AWS4${settings.R2_SECRET_ACCESS_KEY}`, day), "auto"),
        "s3",
      ),
      "aws4_request",
    );
    headers.authorization = `AWS4-HMAC-SHA256 Credential=${settings.R2_ACCESS_KEY_ID}/${scope}, SignedHeaders=${names.join(";")}, Signature=${createHmac(
      "sha256",
      signing,
    )
      .update(`AWS4-HMAC-SHA256\n${date}\n${scope}\n${hash(canonical)}`)
      .digest("hex")}`;
    if (length !== undefined) headers["content-length"] = String(length);

    const response = await fetcher(`https://${host}${uri}`, {
      method,
      headers,
      body,
      duplex: body ? "half" : undefined,
      signal: AbortSignal.timeout(120000),
      redirect: "error",
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      if (allowNotFound && response.status === 404) return null;
      if (response.status !== 404 && response.status !== 412) {
        console.error(`R2 ${method} ${uri} failed (${response.status}):`, detail);
      }
      throw fail(
        response.status === 404 ? 404 : response.status === 412 ? 409 : 502,
        response.status === 404
          ? "Image missing from storage"
          : response.status === 412
            ? "Image already uploaded"
            : "Cloudflare storage request failed",
      );
    }
    return response;
  }

  return {
    pathFor(id, mime) {
      if (mime.startsWith("image/")) {
        configured();
        return `r2:${id}`;
      }
      return id;
    },

    async write(path, source, expected, max, mime) {
      if (!path.startsWith("r2:"))
        return local.write(path, source, expected, max, mime);
      keyFor(path);
      configured();
      if (!mime?.startsWith("image/"))
        throw fail(400, "R2 storage accepts images only");
      if (active >= 2)
        throw fail(503, "Image processing is busy. Try again shortly.");
      active++;
      let dir;
      try {
        dir = await mkdtemp(join(tmpdir(), "hoe-r2-"));
        const rawFile = join(dir, "raw.bin");
        const brFile = join(dir, "image.br");
        let rawBytes = 0;
        let overRawLimit = false;
        let header = Buffer.alloc(0);

        await pipeline(
          source,
          new Transform({
            transform(chunk, enc, cb) {
              rawBytes += chunk.length;
              if (header.length < 32)
                header = Buffer.concat([
                  header,
                  chunk.subarray(0, 32 - header.length),
                ]);
              if (rawBytes > expected || rawBytes > max) {
                overRawLimit = true;
                return cb();
              }
              cb(null, chunk);
            },
          }),
          createWriteStream(rawFile, { flags: "wx", mode: 0o600 }),
        );

        if (overRawLimit) throw fail(413, "Image exceeds upload size");
        if (rawBytes !== expected)
          throw fail(400, "File size does not match upload");
        if (!matchesMedia(header, mime))
          throw fail(
            400,
            "File content does not match the selected media type",
          );

        const rawBuffer = await readFile(rawFile);
        const compressedBuffer = await compressToTarget(rawBuffer, mime);
        await writeFile(brFile, compressedBuffer, { mode: 0o600 });

        const result = await request(
          "PUT",
          path,
          createReadStream(brFile),
          hash(compressedBuffer),
          (await stat(brFile)).size,
          ".br",
        );
        await result.body?.cancel();
      } finally {
        active--;
        if (dir) await rm(dir, { recursive: true, force: true });
      }
    },

    async remove(path) {
      if (!path.startsWith("r2:")) return local.remove(path);
      const resBr = await request(
        "DELETE",
        path,
        undefined,
        hash(""),
        undefined,
        ".br",
        true,
      );
      if (resBr) await resBr.body?.cancel();
      const resGz = await request(
        "DELETE",
        path,
        undefined,
        hash(""),
        undefined,
        ".gz",
        true,
      );
      if (resGz) await resGz.body?.cancel();
    },

    async info(path) {
      if (!path.startsWith("r2:")) return local.info(path);
      const resBr = await request(
        "HEAD",
        path,
        undefined,
        hash(""),
        undefined,
        ".br",
        true,
      );
      if (resBr) return { size: Number(resBr.headers.get("content-length")) };
      const resGz = await request(
        "HEAD",
        path,
        undefined,
        hash(""),
        undefined,
        ".gz",
        false,
      );
      return { size: Number(resGz.headers.get("content-length")) };
    },

    async serve(req, res, media, download = false) {
      if (!media.path.startsWith("r2:"))
        return local.serve(req, res, media, download);

      let isGzipFallback = false;
      let response = await request(
        "GET",
        media.path,
        undefined,
        hash(""),
        undefined,
        ".br",
        true,
      );
      if (!response) {
        isGzipFallback = true;
        response = await request(
          "GET",
          media.path,
          undefined,
          hash(""),
          undefined,
          ".gz",
          false,
        );
      }

      res.type(media.mime);
      res.set("Cache-Control", "private, no-store");
      res.set("X-Content-Type-Options", "nosniff");
      res.set("Accept-Ranges", "none");
      if (download) res.attachment(media.name);

      const decompressor = isGzipFallback
        ? createGunzip()
        : createBrotliDecompress();
      await pipeline(Readable.fromWeb(response.body), decompressor, res);
    },
  };
}