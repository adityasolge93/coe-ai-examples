/**
 * Example: Statelessness & Sliding-window + Rolling Summary Memory
 */
require("dotenv").config();
const OpenAI = require("openai");

const client = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    // timeout: 15000, // Fail fast in 15s instead of waiting 10 minutes
    // maxRetries: 1
});

const ticketStore = new Map();

const MAX_RECENT_MESSAGES = 4; // Most recent 2 prompt + response pairs.

function getOrCreateSession(ticketId) {
    if (!ticketStore.has(ticketId)) {
        ticketStore.set(ticketId, {
            summary: "No prior history",
            recentMessages: []
        });
    }

    return ticketStore.get(ticketId);
}

async function compressOldMessages(existingSummary, messagesToCompress) {
    const formatted = messagesToCompress.map((m) =>
        `${m.role.toUpperCase()}: ${m.content}`
    ).join("\n");

    const response = await client.chat.completions.create({
        model: "gemini-3.5-flash",
        temperature: 0,
        messages: [
            {
                role: "system",
                content: "Update the support ticket summary with key facts (names, or order ids, error codes, steps already tried. Be ultra-concise (max 3 sentences)"
            },
            {
                role: "user",
                content: `Existing summary: ${existingSummary}\n\nNew turn to fold in: ${formatted}`
            }
        ]
    });

    return response.choices[0].message.content;
}

async function handleCustomerTurn(ticketId, userMessage) {
    const session = getOrCreateSession(ticketId);

    // 1. Append userMessage to existing history
    session.recentMessages.push({ role: "user", content: userMessage });

    // 2. If the recent history exceeds the max window.
    if (session.recentMessages.length > MAX_RECENT_MESSAGES) {
        const overflow = session.recentMessages.splice(0, 2);
        session.summary = await compressOldMessages(session.summary, overflow);
        console.log(`[Memory Compacted for ticketId: ${ticketId}]. New Summary: ${session.summary}`);
    }

    // 3. Get the response to user query while retaining the existing context via summary
    const response = await client.chat.completions.create({
        model: "gemini-3.5-flash",
        temperature: 0.3,
        messages: [
            {
                role: "system",
                content: `
                    You are a SaaS support engineer. 
                    Do not ask the user to repeat information already captured in the summary
                    \n\n. <summary>${session.summary}</summary>`
            },
            ...session.recentMessages
        ]
    });

    const assistantReply = response.choices[0].message.content;

    // 4. Save the assistant reply in session
    session.recentMessages.push({ role: "assistant", content: assistantReply });

    return {
        reply: assistantReply,
        promptTokens: response.usage.prompt_tokens
    };
}

async function simulateSupportChat() {
    const ticketId = "TKT-007";
    const turns = [
        "Hi, I'm John. My system id is XYZ and I'm using pro subscription",
        "I tried to export all the transactions today to CSV file, and it failed with error 504",
        "Yes, I tried limiting to smaller window like 7 days",
        "Also, is my plan eligible for priority support",
    ];

    for (const msg of turns) {
        console.log(`User: ${msg}`);
        const { reply, promptTokens } = await handleCustomerTurn(ticketId, msg);
        console.log(`Agent: (prompt tokens: ${promptTokens}): ${reply}\n`);
    }
}

simulateSupportChat();