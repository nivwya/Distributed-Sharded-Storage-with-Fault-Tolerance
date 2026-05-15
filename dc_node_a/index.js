import express from "express";
import cors from "cors";
import fs from "fs";

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/store", express.raw({ type: 'application/octet-stream', limit: '10mb' }));
const file_path = "./app";

app.post("/store/getshard", async (req, res) => {
    const { username, file_name } = req.body; 

    try {
        const fullPath = `${file_path}/${username}/${file_name}`;
        console.log(`Reading from: ${fullPath}`); // Good for debugging
        
        const data = await fs.promises.readFile(fullPath);
        res.send(data);
    } catch (error) {
        console.log(error.toString());
        res.status(500).send("Error reading file");
    }
});

app.post("/store", async (req, res) => {
    // 1. Extract from headers (Matching your Orchestrator's X- headers)
    const username = req.headers['x-username'];
    const filename = req.headers['x-filename'];
    const shardNo = req.headers['x-shard-no'];

    // Validation
    if (!username || !filename || !shardNo) {
        return res.status(400).send("Metadata headers missing");
    }

    // 2. Build the path (Consistent with your download logic)
    const shardName = `${filename}.part${shardNo}`;
    const userDir = `${file_path}/${username}`;
    const fullPath = `${userDir}/${shardName}`;

    try {
        // 3. Ensure the /app/Jason directory exists
        await fs.promises.mkdir(userDir, { recursive: true });

        // 4. req.body IS the partBuffer because you sent it as the 'body'
        // NO 'utf-8' here—keep it binary!
        await fs.promises.writeFile(fullPath, req.body); 
        
        console.log(`Saved shard: ${fullPath}`);
        res.send("Shard uploaded successfully");
    } catch (error) {
        console.error("Storage Error:", error.toString());
        res.status(500).send("Internal Storage Error");
    }
});

app.listen(3000,()=>{
    console.log("Server started on 3000");
})
