import express from "express";
import serverless from "serverless-http";
import { createServer } from "../../server/index";

// Create the Express app
const app = createServer();

// Configure serverless handler
const handler = serverless(app, {
  binary: false
});

export { handler };
