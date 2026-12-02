/**
 * Example: SSE Support Server
 * 
 * This example works in two-parts
 *  1. Calls LLM to triage issue
 *  2. Calls LLM again if human intervention is not required.
 *      In this case, it streams the response back.
 * 
 * How to test?
 *  1. Open postman
 *      1. Select POST request
 *      2. Enter http://localhost:3000/api/support/stream
 *      3. Enter body as { "message": "Your prompt about the issue "}
 *      4. Click send. Make sure you start the server by running `node src/example6.js`
 */
require("dotenv").config();
const express = require("express");
const { z } = require("zod");
const { zodResponseFormat } = require("openai/helpers/zod");
const OpenAI = require("openai");

const app = express();
app.use(express.json()); // Middleware to convert JSON string into JS Object.

const client = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    timeout: 15000, // Fail fast in 15s instead of waiting 10 minutes
    maxRetries: 1
});

const TriageSchema = z.object({
    category: z.enum(["BILLING", "TECHNICAL", "GENERAL"]),
    requiresHuman: z.boolean(),
    escalationRequired: z.string().nullable()
});

async function triageMessage(message) {
    console.log('Traiging Issue');
    const response = await client.chat.completions.parse({
        model: "gemini-3.5-flash",
        temperature: 0.0,
        messages: [
            {
                role: "system",
                content: "Classify the support message. Set requiresHuman=true only for refunds, legal threats, or account lockouts"
            },
            {
                role: "user",
                content: `<ticket_data>\n${message}\n</ticket_data>`
            }
        ],
        response_format: zodResponseFormat(TriageSchema, "triage")
    });

    console.log('Traiging Issue completed');
    return response.choices[0].message.parsed;
}

app.post("/api/support/stream", async (request, response) => {
    const { message } = request.body;
    if (!message) {
        return response.status(400).json({ error: "messsage is mandatory" });
    }

    // Configuration to enable SSE
    response.setHeader("Content-Type", "text/event-stream");
    response.setHeader("Cache-Control", "no-cache");
    response.setHeader("Connection", "keep-alive");

    // This is needed to ensure if user closes the window/tab, while the server
    // is getting response from LLM, we don't spend tokens unnecessary.
    const abortController = new AbortController(); // Javascript provided control to manage the current request.
    request.on("close", () => {
        abortController.abort();
    });

    const sendEvent = (event, data) => {
        response.write(`event: ${event}\ndata: ${data}`);
    };

    try {
        // 1. Run the triage
        const triage = await triageMessage(message);
        sendEvent("triage", triage);

        if (triage.requiresHuman) {
            sendEvent("token", { text: "I am routing your request to senior specialist. It will take 15 minutes" });
            sendEvent("done", { escalated: true });
            return response.end();
        }

        // 2. Call LLM to get the resolution of user query and stream it back
        const stream = await client.chat.completions.create({
            model: "gemini-3.5-flash",
            temperature: 0.3,
            stream: true,
            stream_options: { include_usage: true },
            messages: [
                {
                    role: "system",
                    content: "You are a helpful SaaS customer support agent. Give clear, step-by-step troubleshooting instructions"
                },
                {
                    role: "user",
                    content: `<customer_query>\n${message}\n</customer_query>`
                }
            ]
        });

        for await (const chunk of stream) {
            const token = chunk.choices[0]?.delta?.content || "";

            if (token) {
                sendEvent("token", { text: token });
            }
        }

        sendEvent("done", { escalated: false });
        return response.end();
    } catch (error) {
        console.log(error);
        sendEvent("error", { error: 'Internal server error' });
        response.end();
    }
});

app.listen(3000, () => {
    console.log(`SSE Server Running on port 3000`);
});