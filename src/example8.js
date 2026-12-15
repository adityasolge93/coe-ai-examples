require("dotenv").config();
const OpenAI = require("openai");
const { z } = require("zod");
const { zodFunction } = require("openai/helpers/zod");

const client = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

// -- MOCK DATA -- 
// In real application, we'll use real data.
const CUSTOMERS = {
    "john@example.com": { id: "CUST-11", name: "John Cena", plan: "PRO", walletBalance: 0 }
};

const INVOICES = [
    { invoiceId: "INV-901", customerId: "CUST-11", amount: 2500, status: "DUPLICATE_CHARGE" },
    { invoiceId: "INV-900", customerId: "CUST-11", amount: 2500, status: "PAID" },
];

const TOOL_REGISTRY = {
    getCustomerByEmail: {
        description: "Find customer ID, name, subscription plan, and wallet balance using their email address",
        schema: z.object({
            email: z.string().email().describe("Customer's registered email address"),
        }),
        execute: async ({ email }) => {
            return CUSTOMERS[email] || { error: "Customer with given email not found" }
        }
    },

    getCustomerInvoices: {
        description: "List all customer invoices for the given customer id",
        schema: z.object({
            customerId: z.string().describe("Internal customer ID which starts with CUST-"),
        }),
        execute: async ({ customerId }) => {
            return INVOICES.filter((inv) => inv.customerId === customerId);
        }
    },

    issueInstantRefund: {
        description: "Refund a duplicate invoice amount back to customer's original account via razorpay",
        schema: z.object({
            invoiceId: z.string().describe("The invoice ID which starts with INV-"),
            reason: z.string().describe("A one line summary of refund reason"),
        }),
        execute: async ({ invoiceId, reason }) => {
            const invoice = INVOICES.find((i) => i.invoiceId === invoiceId);
            if (!invoice) return { success: false, error: "Invoice not found" };
            invoice.status = "REFUNDED";
            return { success: true, refundedAmount: invoice.amount, invoiceId, reason };
        }
    }
};

const toolDefinitions = Object.entries(TOOL_REGISTRY).map(([name, tool]) => 
    zodFunction({
        name, description: tool.description, parameters: tool.schema
    })
);

async function runSupportAgent(query) {
    const MAX_STEPS = 5;
    let step = 0;

    const messages = [
        {
            role: "system",
            content: [
                "You are an autonomous Customer Support Agent",
                "Use your tools step-by-step to investigate and resolve customer billing issues.",
                "Never guess invoice IDs or customer IDs - always look them up first",
                "If a policy blocks an action, explain clearly to the customer that it has been queued for human review",
                "Do not assume email id or invoice id unless customer mention it in the prompt",
                "If the email of the user not present in the prompt, do not attempt to make tool call"
            ].join(" ")
        },
        {
            role: "user",
            content: `<ticket-data>\n${query}\n</ticket-data>`
        },
    ];

    while (step < MAX_STEPS) {
        step++;
        console.log(`\n-- AGENT STEP ${step}/${MAX_STEPS}`);

        const response = await client.chat.completions.create({
            model: "gemini-3.5-flash-lite",
            temperature: 0,
            messages,
            tools: toolDefinitions
        });

        const msg = response.choices[0].message;
        messages.push(msg);

        // Exit Condition
        if (!msg.tool_calls || msg.tool_calls.length === 0) {
            return {
                stepsTaken: step,
                answer: msg.content
            };
        }

        // Execute all requested tools
        for (const call of msg.tool_calls) {
            const toolName = call.function.name;
            const tool = TOOL_REGISTRY[toolName];

            console.log(`[TOOL CALL] ${toolName}(${call.function.arguments})`);

            let toolOutput;
            try {
                if (!tool) throw new Error(`Unknown tool error: ${toolName}`);

                const rawArgs = JSON.parse(call.function.arguments);
                const validatedArgs = tool.schema.parse(rawArgs);
                toolOutput = await tool.execute(validatedArgs);
            } catch (error) {
                toolOutput = { error: error };
            }

            console.log(`[TOOL_OUTPUT] ${JSON.stringify(toolOutput)}`);

            messages.push({
                role: "tool",
                tool_call_id: call.id,
                content: JSON.stringify(toolOutput),
            });
        }


    }

    throw new Error(`Agent Aborted: Exceeded maximum step limit ${MAX_STEPS}`);
};

runSupportAgent("Hi, I'm John (john@example.com). I noticed I got charged $2500 twice this month! Can you please refund the duplicate charge?")
    .then(response => {
        console.log(`\n Completed in ${response.stepsTaken} steps.`);
        console.log(`Customer Response: \n ${response.answer}`)
    })
    .catch(err => {
        console.log(`Agent Error: ${err}`);
    })

/**
 * Sample Output:
 * Adityas-MacBook-Pro:coe-fsd-ai-examples adityasolge$ node src/example8.js 
    ◇ injected env (1) from .env

    -- AGENT STEP 1/5
    [TOOL CALL] getCustomerByEmail({"email":"john@example.com"})
    [TOOL_OUTPUT] {"id":"CUST-11","name":"John Cena","plan":"PRO","walletBalance":0}

    -- AGENT STEP 2/5
    [TOOL CALL] getCustomerInvoices({"customerId":"CUST-11"})
    [TOOL_OUTPUT] [{"invoiceId":"INV-901","customerId":"CUST-11","amount":2500,"status":"DUPLICATE_CHARGE"},{"invoiceId":"INV-900","customerId":"CUST-11","amount":2500,"status":"PAID"}]

    -- AGENT STEP 3/5
    [TOOL CALL] issueInstantRefund({"reason":"Duplicate charge refund","invoiceId":"INV-901"})
    [TOOL_OUTPUT] {"success":true,"refundedAmount":2500,"invoiceId":"INV-901","reason":"Duplicate charge refund"}

    -- AGENT STEP 4/5

    Completed in 4 steps.
    Customer Response: 
    Hi John,

    I have successfully investigated your account and found the duplicate invoice (`INV-901`) for the $2,500 charge. I have processed an instant refund for this duplicate charge back to your original payment method. 

    Let me know if you need help with anything else!
 */