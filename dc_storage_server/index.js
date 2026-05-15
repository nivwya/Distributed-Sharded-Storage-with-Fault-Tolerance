import express from "express";
import fs from "fs-extra";
import path from "path";

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to capture the raw binary shard (application/octet-stream)
// Set the limit high enough for your expected shard sizes
app.use(express.raw({ type: "application/octet-stream", limit: "100mb" }));

app.post("/store", async (req, res) => {
  const username = req.headers["x-username"];
  const filename = req.headers["x-filename"];
  const shardNo = req.headers["x-shard-no"];

  if (!username || !filename || !shardNo) {
    return res.status(400).send("Missing required headers: X-Username, X-Filename, or X-Shard-No");
  }

  // Define the path within the /app directory (mounted to your PVC)
  const userDir = path.join("/app", username);
  const filePath = path.join(userDir, `${filename}.part${shardNo}`);

  try {
    // Ensure the user's folder exists in the PVC 
    await fs.ensureDir(userDir);
    
    // req.body contains the binary Buffer sent by the Orchestrator
    await fs.writeFile(filePath, req.body);
    
    console.log(`Stored: ${filePath}`);
    res.status(200).send(`Shard ${shardNo} stored successfully on this node.`);
  } catch (err) {
    console.error("Storage Error:", err);
    res.status(500).send(`Internal Storage Error: ${err.message}`);
  }
});

app.listen(PORT, () => {
  console.log(`Storage Node listening on port ${PORT}`);
});