import express from "express";
import { randomUUID } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const app = express();
app.use(express.json({ limit: "1mb" }));

const API_KEY = process.env.PIXABAY_API_KEY;
const PORT = Number(process.env.PORT || 3000);
const ACCESS_TOKEN = process.env.MCP_ACCESS_TOKEN; // strongly recommended

if (!API_KEY) {
  console.error("Missing PIXABAY_API_KEY environment variable.");
  process.exit(1);
}

function authorize(req, res, next) {
  if (!ACCESS_TOKEN) return next();
  const supplied = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (supplied !== ACCESS_TOKEN) return res.status(401).json({ error: "Unauthorized" });
  next();
}

async function pixabay(endpoint, params) {
  const url = new URL(`https://pixabay.com/api/${endpoint}`);
  url.searchParams.set("key", API_KEY);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  const response = await fetch(url);
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Pixabay API returned ${response.status}: ${detail.slice(0, 300)}`);
  }
  return response.json();
}

function makeServer() {
  const server = new McpServer({
    name: "naim-pixabay-media-finder",
    version: "1.0.0"
  });

  server.tool(
    "search_pixabay_images",
    "Search Pixabay's free-to-use stock image library. Always show Pixabay attribution and remind users to check the license for each asset.",
    {
      query: z.string().min(1).max(100).describe("Search phrase, preferably in English for better results"),
      per_page: z.number().int().min(3).max(30).optional().default(10),
      orientation: z.enum(["all", "horizontal", "vertical"]).optional().default("all"),
      image_type: z.enum(["all", "photo", "illustration", "vector"]).optional().default("all"),
      category: z.string().optional()
    },
    async ({ query, per_page, orientation, image_type, category }) => {
      const data = await pixabay("", {
        q: query, per_page, orientation, image_type, category, safesearch: "true"
      });
      const results = (data.hits || []).map((x) => ({
        id: x.id,
        tags: x.tags,
        preview: x.webformatURL || x.previewURL,
        image: x.largeImageURL || x.webformatURL,
        page: x.pageURL,
        width: x.imageWidth,
        height: x.imageHeight,
        downloads: x.downloads,
        user: x.user
      }));
      return {
        content: [{ type: "text", text: JSON.stringify({
          source: "Pixabay",
          total: data.total,
          totalHits: data.totalHits,
          results,
          attribution: "Images from Pixabay. Review the Pixabay Content License and asset-specific rights before commercial use."
        }, null, 2) }]
      };
    }
  );

  server.tool(
    "search_pixabay_videos",
    "Search Pixabay's free-to-use stock video library. Returns preview and available video file URLs, dimensions and duration. Always show Pixabay attribution and remind users to check the license.",
    {
      query: z.string().min(1).max(100).describe("Search phrase, preferably in English for better results"),
      per_page: z.number().int().min(3).max(30).optional().default(10),
      video_type: z.enum(["all", "film", "animation"]).optional().default("all"),
      min_width: z.number().int().min(0).optional(),
      min_height: z.number().int().min(0).optional()
    },
    async ({ query, per_page, video_type, min_width, min_height }) => {
      const data = await pixabay("/videos/", {
        q: query, per_page, video_type, min_width, min_height, safesearch: "true"
      });
      const results = (data.hits || []).map((x) => ({
        id: x.id,
        tags: x.tags,
        duration_seconds: x.duration,
        preview_image: x.userImageURL,
        page: x.pageURL,
        videos: Object.fromEntries(
          Object.entries(x.videos || {}).map(([quality, v]) => [quality, {
            url: v.url, width: v.width, height: v.height, size_bytes: v.size
          }])
        ),
        user: x.user,
        views: x.views,
        downloads: x.downloads
      }));
      return {
        content: [{ type: "text", text: JSON.stringify({
          source: "Pixabay",
          total: data.total,
          totalHits: data.totalHits,
          results,
          attribution: "Videos from Pixabay. Review the Pixabay Content License and asset-specific rights before commercial use."
        }, null, 2) }]
      };
    }
  );

  return server;
}

app.get("/health", (_req, res) => res.json({ ok: true, service: "Naim Pixabay MCP" }));

app.post("/mcp", authorize, async (req, res) => {
  const server = makeServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined
  });
  res.on("close", () => { transport.close(); server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed:", error);
    if (!res.headersSent) res.status(500).json({ error: "MCP request failed" });
  }
});

app.get("/mcp", authorize, (_req, res) => {
  res.status(405).send("Use POST for MCP requests.");
});
app.delete("/mcp", authorize, (_req, res) => {
  res.status(405).send("Stateless MCP endpoint.");
});

app.listen(PORT, () => {
  console.log(`Naim Pixabay MCP listening on port ${PORT}`);
});