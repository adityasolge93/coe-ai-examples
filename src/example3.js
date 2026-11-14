/**
 * Chain-of-Thought (COT) via Schema Ordering.
 * 
 * Problem: How LLMs actually generate tokens: 
 *      Models predict one token at a time, left-to-right. 
 *      They cannot "think silently" before emitting the first field of a JSON object.
 *      If urgency is the first key in your Zod object, the model guesses the urgency 
 *      immediately and then rationalizes it. 
 * 
 * Solution: By putting reasoningStepByStep first, 
 *      the model is forced to analyze the facts 
 *      before picking the urgency enum.
 * 
 * Trade-offs: Adding reasoningStepByStep results in higher token consumption. See 
 *      and run below examples with different prompts to see it in action.
 */

require("dotenv").config();
const OpenAI = require("openai");
const { z } = require("zod");
const { zodResponseFormat } = require("openai/helpers/zod");

const client = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

// THEORY IN ACTION: Field order controls reasoning order.
// 'reasoningStepByStep' MUST come BEFORE 'urgency' so the model evaluates impact first.
const SmartTriageSchema = z.object({
    // Uncomment below to notice how urgency is not evaluated first but results in higher token usage.
    // reasoningStepByStep: z
    //     .string()
    //     .describe("Analyze user impact, workaround availability, and severity criteria BEFORE choosing urgency."),
    urgency: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    category: z.enum(["BILLING", "AUTH", "TECHNICAL_BUG", "FEATURE_REQUEST"]),
    identifiedIssues: z.array(z.string()),
    requiresHumanEscalation: z.boolean(),
});

async function extractWithReasoning(unstructuredEmail) {
    const startTime = Date.now();

    const response = await client.chat.completions.parse({
        model: "gemini-3.5-flash",
        temperature: 0,
        messages: [
            {
                role: "system",
                content: `You are a Senior Support Triage Engineer. Evaluate the ticket inside <ticket_data>.
                    Severity Rules:
                    - CRITICAL: Complete outage or security breach affecting all users.
                    - HIGH: Major feature broken with no workaround.
                    - MEDIUM: Feature broken, but a working workaround exists.
                    - LOW: Minor UI glitch or cosmetic issue.`,
            },
            {
                role: "user",
                content: `<ticket_data>\n${unstructuredEmail}\n</ticket_data>`,
            },
        ],
        response_format: zodResponseFormat(SmartTriageSchema, "smart_triage"),
    });

    const durationMs = Date.now() - startTime;
    const usage = response.usage;
    console.log(`Latency: ${durationMs}ms | Output Tokens: ${usage?.completion_tokens}`);

    return response.choices[0].message.parsed;
}

const ambiguousTicket = `
    URGENT!! The Export to CSV button on our monthly report is throwing a 500 error!
    We have a board meeting in 2 hours. Luckily the Export to Excel (.xlsx) button still 
    downloads the exact same data, so we are using that for now, please fix CSV soon.
`;

extractWithReasoning(ambiguousTicket)
    .then((data) => console.log(JSON.stringify(data, null, 2)))
    .catch((err) => console.error("Error:", err));