/**
 * This example demostrate how you can invoke LLM via API and enforce
 * response format.
 */

require('dotenv').config();
const OpenAI = require('openai');
const { z } = require('zod');
const { zodResponseFormat } = require('openai/helpers/zod');

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
    console.error('No API key found in .env');
    process.exit();
}

const client = new OpenAI({
    apiKey: apiKey,
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/'
});

const suportTicketSystem = z.object({
    customerName: z.string().nullable(),
    urgency: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    category: z.enum(["BILLING", "AUTH", "TECHNICAL_BUG", "FEATURE_REQUEST"]),
    identifiedIssues: z.array(z.string()),
    requiresHumanEscalation: z.boolean(),
    confidenceScore: z.number().min(0).max(1)
});

async function extractTicketData(customerQuery) {
    const startTime = Date.now();

    const response = await client.chat.completions.parse({
        model: "gemini-3.5-flash",
        temperature: 0,
        messages: [
            {
                role: "system",
                content: "You are an automated support ticket analyzer. Extract triage data from the provided customer query"
            }, 
            {
                role: "user",
                content: customerQuery
            }
        ],
        response_format: zodResponseFormat(suportTicketSystem, "ticket_extraction")
    });

    const durationInMs = Date.now() - startTime;
    console.log(`LLM response time: ${durationInMs} ms`);

    return response.choices[0].message.parsed;
}

const sampleCustomerQuery = `
    Hey guys, I am not able to login and its failing since last 20 minutes.
    We need to make urgent order as we're hungry. Please resolve it asap.
`;

extractTicketData(sampleCustomerQuery)
    .then(data => console.log(JSON.stringify(data, null, 2)))
    .catch(error => console.log(error));