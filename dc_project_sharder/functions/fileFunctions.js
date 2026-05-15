import redisClient from "../redis.config.js";
import multer from "multer";
import fs from "fs";
import dotenv from "dotenv"
dotenv.config();



/**
 * Breaks a multer file.buffer into 3 parts and uploads each part to two nodes:
 * part1 -> A & B
 * part2 -> B & C
 * part3 -> C & A
 *
 * Expects env vars: NODE_A, NODE_B, NODE_C (base URLs, no trailing /store)
 * POSTs to `${node}/store` with headers:
 *  - X-Username
 *  - X-Filename
 *  - X-Shard-No
 * Body is the binary part (application/octet-stream).
 *
 * Also stores mapping in Redis using HSET:
 *   key: `${username}:${filename}`
 *   field: `part${shardNo}`
 *   value: JSON.stringify({ main: nodeUrl1, replica: nodeUrl2 })
 */
export async function breakAndUploadFiles(file, username, filename) {
  if (!file || !file.buffer) {
    throw new Error("file (multer) with buffer is required");
  }

  const NODE_A = process.env.NODE_A;
  const NODE_B = process.env.NODE_B;
  const NODE_C = process.env.NODE_C;
  if (!NODE_A || !NODE_B || !NODE_C) {
    throw new Error("NODE_A, NODE_B and NODE_C must be set in .env");
  }

  const nodePairs = [
    [NODE_A, NODE_B], // part 1 -> A & B
    [NODE_B, NODE_C], // part 2 -> B & C
    [NODE_C, NODE_A], // part 3 -> C & A
  ];

  // helper to persist mapping to Redis (supports node-redis v4 or legacy callback)
  async function saveShardMapping(username, filename, shardNo, mainNode, replicaNode) {
    const key = `${username}:${filename}`;
    const field = `part${shardNo}`;
    const value = JSON.stringify({ main: mainNode, replica: replicaNode });
    if (typeof redisClient.hSet === "function") {
      // node-redis v4
      return redisClient.hSet(key, field, value);
    }
    // fallback to callback-style client
    return new Promise((resolve, reject) => {
      redisClient.hset(key, field, value, (err, res) => {
        if (err) return reject(err);
        resolve(res);
      });
    });
  }

  const totalSize = file.buffer.length;
  const partSize = Math.ceil(totalSize / 3);

  for (let i = 0; i < 3; i++) {
    const start = i * partSize;
    const remaining = Math.max(0, totalSize - start);
    const size = Math.min(partSize, remaining);
    if (size <= 0) break;

    // create an independent Buffer for the part (non-blocking)
    const partBuffer = Buffer.from(file.buffer.subarray(start, start + size));

    const [node1, node2] = nodePairs[i];

    // upload to both nodes in parallel
    const uploadToNode = async (nodeUrl) => {
      const url = nodeUrl.replace(/\/+$/, "") + "/store";
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "X-Username": username,
          "X-Filename": filename,
          "X-Shard-No": String(i + 1),
        },
        body: partBuffer,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Upload to ${url} failed: ${res.status} ${res.statusText} ${text}`);
      }
      return url;
    };

    // attempt both uploads; if either fails, throw
    const results = await Promise.allSettled([uploadToNode(node1), uploadToNode(node2)]);
    const rejected = results.find(r => r.status === "rejected");
    if (rejected) {
      throw rejected.reason;
    }

    // save mapping in redis: main and replica (order preserved as node1/node2)
    await saveShardMapping(
      username,
      filename,
      i + 1,
      node1.replace(/\/+$/, "") + "/store",
      node2.replace(/\/+$/, "") + "/store"
    );
  }

  return { ok: true };
}

export async function reconstructFile(username, filename) {
  if (!username || !filename) {
    throw new Error("username and filename are required");
  }

  const key = `${username}:${filename}`;

  // helper to read mapping from redis (v4 or legacy)
  async function getShardMappings() {
    if (typeof redisClient.hGetAll === "function") {
      // node-redis v4 returns an object with fields
      return redisClient.hGetAll(key);
    }
    return new Promise((resolve, reject) => {
      redisClient.hgetall(key, (err, res) => {
        if (err) return reject(err);
        resolve(res || {});
      });
    });
  }

  const mappings = await getShardMappings();
  if (!mappings || Object.keys(mappings).length === 0) {
    throw new Error("no shard mapping found for given username and filename");
  }

  // helper to fetch a shard from a node using the storage node's /getshard API
  async function fetchShardFromNode(nodeUrl, shardNo) {
    const url = nodeUrl.replace(/\/+$/, "") + "/getshard";
    // storage node expects { file_name } in POST body; assume node stored shard as `${username}_${filename}_part${shardNo}`
    const file_name = `${filename}.part${shardNo}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        username: username,
        file_name: file_name 
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`GET shard from ${url} failed: ${res.status} ${res.statusText} ${text}`);
    }
    // storage node may return text; use arrayBuffer to preserve bytes
    const ab = await res.arrayBuffer();
    return Buffer.from(ab);
  }

  const parts = [];

  for (let shardNo = 1; shardNo <= 3; shardNo++) {
    const field = `part${shardNo}`;
    const raw = mappings[field];
    if (!raw) {
      throw new Error(`mapping for ${field} not found`);
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      throw new Error(`invalid shard mapping for ${field}`);
    }

    const mainNode = parsed.main;
    const replicaNode = parsed.replica;

    // try main first, fallback to replica
    let buf;
    try {
      buf = await fetchShardFromNode(mainNode, shardNo);
    } catch (errMain) {
      if (!replicaNode) throw errMain;
      try {
        buf = await fetchShardFromNode(replicaNode, shardNo);
      } catch (errRep) {
        // both failed
        throw new Error(`failed to fetch shard ${shardNo} from main and replica: ${errMain.message}; ${errRep.message}`);
      }
    }

    parts.push(buf);
  }

  // join parts in order and return Buffer
  return Buffer.concat(parts);
}
