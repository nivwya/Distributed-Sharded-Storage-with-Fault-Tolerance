# Distributed Sharded Storage with Fault Tolerance

A distributed storage system where files are split into shards and stored across multiple storage nodes with replication for fault tolerance.

## Features
- File sharding and reconstruction
- Distributed storage across multiple nodes
- Cross-replication for fault tolerance
- File recovery during node failure
- Containerized microservices architecture

## Tech Stack
- React
- Node.js
- Express.js
- Redis
- MySQL
- Docker
- Kubernetes
- JWT Authentication

## How It Works
1. User uploads a file from the frontend
2. The File Orchestrator splits the file into shards
3. Shards are distributed and replicated across storage nodes
4. Metadata is stored in Redis
5. During download, shards are fetched and reconstructed into the original file

## Fault Tolerance
Each storage node stores replica shards from other nodes, allowing file recovery even if a node goes down.

## Goal
To understand the core concepts behind cloud storage systems such as sharding, replication, distributed systems, and fault tolerance.

### Team Memebers: Niveditha, Zalak, Maithreyi, Kruti, Ashmi
