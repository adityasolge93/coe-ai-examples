/**
 * Example: LLM API Streaming Response
 * Concept: Streaming vs Blocking Responses
 * 
 */
require("dotenv").config();
const OpenAI = require("openai");
const { z } = require("zod");
const { zodResponseFormat } = require("openai/helpers/zod");

const client = new OpenAI({
    apiKey: process.env.GEMINI_API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

async function streamSupportReply(customerQuery) {
    const startTime = Date.now(); // Capture overall response time of the LLM.
    let firstTokenTime = null; // Capture the time it took LLM to send first chunk of tokens.

    const stream = await client.chat.completions.create({
        model: "gemini-3.5-flash",
        temperature: 0.3,
        stream: true,
        stream_options:  { include_usage: true },
        messages: [
            {
                role: "system",
                content: "You are a helpful SaaS customer support agent. Give clear, step-by-step troubleshooting instructions"
            },
            {
                role: "user",
                content: `<customer_query>\n${customerQuery}\n</customer_query>`
            }
        ]
    });

    process.stdout.write("Agent: "); 
    
    for await (const chunk of stream) {
        const token = chunk.choices[0]?.delta?.content || "";

        if (token && !firstTokenTime) {
            firstTokenTime = Date.now() - startTime;
        }

        process.stdout.write(token);

        if (chunk.usage) {
            console.log("\n\n --- USAGE ---");
            console.log(`TTFT (Time to First Token): ${firstTokenTime}ms`);
            console.log(`Total Generation Time: ${Date.now() - startTime}ms`);
            console.log(`Token usage: ${chunk.usage.total_tokens}`);
        }
    }
}

streamSupportReply("My webhook events are returning 401 unauthorized even though I generated my API keys");

/**
 * Sample Response:
 * Adityas-MacBook-Pro:coe-fsd-ai-examples adityasolge$ node src/example5.js 
◇ injected env (1) from .env
Agent: Hi there,

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 18172ms
Token usage: 973


Thanks for reaching out! A `401 Unauthorized` status code indicates that our servers are rejecting the credentials sent with your

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 18226ms
Token usage: 999
 request. Even though you’ve generated your API keys, a few common configuration issues can cause this error.

Please

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 18467ms
Token usage: 1023
 follow these step-by-step troubleshooting instructions to resolve the issue:

---

### Step 1: Verify Web

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 18491ms
Token usage: 1047
hook Secret vs. API Key
Make sure you are using the correct credentials for webhooks. 
* **Standard API Keys** are used

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 18596ms
Token usage: 1076
 to authenticate requests *you send to our API*.
* **Webhook Signing Secrets** are often required to verify payloads *sent

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 18803ms
Token usage: 1101
 to your server* or to register webhook endpoints. 

> **Action:** Go to your **Dashboard > Settings > Webhooks

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 18996ms
Token usage: 1127
** and confirm whether your endpoint requires a **Webhook Secret** rather than a standard API Key.

---

### Step 2: Check the

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 19181ms
Token usage: 1156
 Authorization Header Format
If your request requires an API key, ensure it is formatted correctly in the request header.

* Most

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 19364ms
Token usage: 1181
 API endpoints expect the header in this exact format:
  ```text
  Authorization: Bearer YOUR_API_KEY


 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 19514ms
Token usage: 1207
  ```
  *(Make sure there is a space between `Bearer` and your key).*
* If our documentation

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 19638ms
Token usage: 1231
 specifies a custom header, ensure it matches:
  ```text
  X-API-Key: YOUR_API_KEY

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 19755ms
Token usage: 1257

  ```

---

### Step 3: Match Environment Credentials (Test vs. Live)
Double-check that

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 19908ms
Token usage: 1282
 your API key environment matches the environment of your webhook endpoint:
* **Test Keys** (`sk_test_...`) will only work with

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 20051ms
Token usage: 1311
 Sandbox/Test endpoints.
* **Live Keys** (`sk_live_...`) will only work in the Production environment.

---



 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 20251ms
Token usage: 1340
### Step 4: Check API Key Permissions (Scopes)
Ensure the API key you generated has the necessary permissions.
1

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 20412ms
Token usage: 1366
. Go to **Dashboard > Developer > API Keys**.
2. Click on the key you are using and verify its **Permissions/

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 20562ms
Token usage: 1393
Scopes**.
3. Ensure it has `Read/Write` access for **Webhooks** or **Events**.

---



 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 20708ms
Token usage: 1419
### Step 5: Check for Hidden Spaces
When copying and pasting your API key into your environment variables (e.g

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 20845ms
Token usage: 1444
., a `.env` file):
* Ensure there are **no leading or trailing spaces**.
* Re-copy

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 20916ms
Token usage: 1468
 the key directly from the dashboard if needed.

---

### Still Having Trouble?
If you've checked the

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 21127ms
Token usage: 1492
 steps above and are still receiving a `401` error, please reply with the following details so we can investigate

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 21260ms
Token usage: 1516
 further:
1. The **Timestamp** (and timezone) of the failed request.
2. The **Event Type

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 21396ms
Token usage: 1541
** or endpoint URL you are trying to reach.
3. The **first 5 characters** of the key you are using (e

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 21612ms
Token usage: 1569
.g., `sk_live_12345...`) — *please never share your full secret key!*

We

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 21747ms
Token usage: 1597
're here to help get this sorted out for you!

 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 21811ms
Token usage: 1609


 --- USAGE ---
TTFT (Time to First Token): 18172ms
Total Generation Time: 21878ms
Token usage: 1609
 */