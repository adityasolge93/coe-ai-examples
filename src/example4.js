/**
 * Few-Shot Prompting for Edge Cases
 * 
 * Zero-Shot vs. Few-Shot: 
 *      Writing a 50-line wall of rules in system often confuses models on edge cases. 
 *      Providing 2 concrete user-assistant pairs in the messages array acts like unit-test, 
 *      showing the exact behavior you expect without writing paragraphs of instructions.
 * 
 * Handling Non-Bugs Cleanly: 
 *      See what happens when a customer sends a feature request instead of a bug. 
 *      Without few-shot examples, models often hallucinate TECHNICAL_BUG or 
 *      invent identifiedIssues.
 */

require("dotenv").config();
const OpenAI = require("openai");
const { z } = require("zod");
const { zodResponseFormat } = require("openai/helpers/zod");

const client = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

const TicketMetadataSchema = z.object({
    reasoningStepByStep: z.string(),
    customerName: z.string().nullable(),
    urgency: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
    category: z.enum(["BILLING", "AUTH", "TECHNICAL_BUG", "FEATURE_REQUEST"]),
    identifiedIssues: z.array(z.string()),
    requiresHumanEscalation: z.boolean(),
});

async function extractWithFewShot(unstructuredEmail) {
    const response = await client.chat.completions.parse({
        model: "gemini-3.5-flash",
        temperature: 0,
        messages: [
            {
                role: "system",
                content: "You are an automated support ticket analyzer. Extract structured triage data strictly following the established examples.",
            },
            // THEORY IN ACTION: Few-Shot Example 1 (Anchors Feature Request handling)
            {
                role: "user",
                content: "<ticket_data>\nHi team, love the app! Would be awesome if you could add a dark mode toggle to the settings page. Thanks, Priya\n</ticket_data>",
            },
            {
                role: "assistant",
                content: JSON.stringify({
                    reasoningStepByStep: "User is politely requesting a new UI theme feature. Nothing is broken, so urgency is LOW and identifiedIssues is empty.",
                    customerName: "Priya",
                    urgency: "LOW",
                    category: "FEATURE_REQUEST",
                    identifiedIssues: [],
                    requiresHumanEscalation: false,
                }),
            },
            // THEORY IN ACTION: Few-Shot Example 2 (Anchors Billing + Escalation handling)
            {
                role: "user",
                content: "<ticket_data>\nWe were double-charged ₹15,000 on our corporate card today and our account still shows 'Payment Pending'. Need this fixed before payroll runs.\n</ticket_data>",
            },
            {
                role: "assistant",
                content: JSON.stringify({
                    reasoningStepByStep: "Duplicate financial charge of ₹15,000 with broken account state requires immediate human billing intervention.",
                    customerName: null,
                    urgency: "HIGH",
                    category: "BILLING",
                    identifiedIssues: ["Duplicate charge of ₹15,000", "Account stuck in Payment Pending status"],
                    requiresHumanEscalation: true,
                }),
            },
            // Actual runtime input from user
            {
                role: "user",
                content: `<ticket_data>\n${unstructuredEmail}\n</ticket_data>`,
            },
        ],
        response_format: zodResponseFormat(TicketMetadataSchema, "ticket_extraction"),
    });

    return response.choices[0].message.parsed;
}

const newIncomingTicket = `
    Hello, can you guys integrate Razorpay UPI autopay for annual subscriptions? Right now we only see credit card options.
    - Rohan
    `;

extractWithFewShot(newIncomingTicket)
    .then((data) => console.log("Few-Shot Output:\n", JSON.stringify(data, null, 2)))
    .catch((err) => console.error("Error:", err));