import express from "express";
import cors from "cors";
import multer from "multer";
import { breakAndUploadFiles,reconstructFile } from "./functions/fileFunctions.js";

const app = express();
app.use(cors());
app.use(express.json());
// On Storage Nodes A, B, and C

app.use(express.raw({ type: 'application/octet-stream', limit: '100mb' }));

// use memory storage so file.buffer is available
const upload = multer({ storage: multer.memoryStorage() });

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});

// expect multipart/form-data with field name "file"
app.post("/upload", upload.single("file"), (req, res) => {
  const file = req.file;
  const { username } = req.body;
  // use provided filename or fallback to originalname from multer
  const filename = req.body.filename || (file && file.originalname);

  breakAndUploadFiles(file, username, filename)
    .then(result => res.json(result))
    .catch(err => res.status(500).json({ error: err.message }));
});

app.get("/download", async (req, res) => {
  const { username, filename } = req.query;
  if (!username || !filename) {
    return res.status(400).json({ error: "username and filename are required" });
  }

  try {
    const fileBuffer = await reconstructFile(username, filename);
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Type", "application/octet-stream");
    res.send(fileBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

