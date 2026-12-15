const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { z } = require('zod');
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");

// Mock Knowledge Base
const SUPPORT_KNOWLEDGE_BASE = {
    refunds: "Refunds under ₹5,000 are processed instantly to the original UPI/card within 3-5 business days.",
    webhooks: "Webhook 401 errors usually happen when the HMAC-SHA256 signature is computed on parsed JSON instead of the raw request buffer.",
    gst: "GST invoices are generated on the 5th of every month and can be downloaded from Billing -> Tax Documents."
};

const server = new McpServer({
    name: "support-mock-mcp-server",
    version: "1.0.0"
});

server.tool("searchSupportPolicy", 
    "Search official company support policies and troubleshooting guides by topics (refunds, webhooks, gst",
    {
        topic: z.enum(["refunds", "webhooks", "gst"]).describe("The policy category to retrieve"),
    },
    async ({ topic }) => {
        const content = SUPPORT_KNOWLEDGE_BASE[topic] || "No policy found for this topic.";
        console.error('I am here!');
        return {
            content: [{ type: "text", text: content }]
        }
    }
);

async function start() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Support Mock MCP server running on stdio...");
}

start();