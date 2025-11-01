import express from 'express';
import { VulnzapClient } from '../../vulnzap-lib/dist';
import { VULNZAP_API_KEY } from './config';

const app = express();
const port = 3000;

const client = new VulnzapClient({
  apiKey: VULNZAP_API_KEY,
  baseUrl: "http://localhost:3001",
});

app.get('/start-scan', async (req, res) => {
  try {
    await client.scanCommit({
      commitHash: "1234567890",
      files: [
        {
          name: "index.js",
          content: `
            const express = require('express');
            const app = express();
            const apiKey = 'skdjcnksjcdnskjcn';
            app.get('/', (req, res) => {
              if (req.headers['x-api-key'] !== apiKey) {
                return res.status(401).send('Unauthorized');
              }
              res.send('Hello World');
            });
            app.listen(3000);
          `,
        },
      ],
      userIdentifier: "test",
    });
    res.send('Scan started');
  } catch (error) {
    console.error('Failed to start scan or get event stream:', error);
    if (!res.headersSent) {
      res.status(500).send('Failed to start scan');
    } else if (res.writable) {
      res.end();
    }
  }
});

client.on("update", (event) => {
  console.log('Received SSE event:', event);
});
client.on("error", (error) => {
  console.error('Error:', error);
});
client.on("completed", async (event: any) => {
  console.log('Scan completed:', event);
  const res = await client.getCompletedCommitScan(event.jobId);
  console.log('Scan results:', res);
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
  console.log('To start a scan, navigate to http://localhost:3000/start-scan');
});
