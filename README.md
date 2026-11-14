# COE AI Examples

## Module-1: LLM Application Engineering
### Module-1.1: LLM Application Fundamentals
We covered LLM architecture in terms of what happens after you send prompt to the LLM.
We didn't cover every component of the LLM and kept it simple to things we can control
as developers. We talked about Tokens, Byte-Pair Encoding Algorithm, Context Window,
KV Cache, Temperature, and Top-P. We also covered how LLMs generate one token at a time
instead of generating entire response at one go.

We covered how to call LLM via API using openai sdk, and structuring output to JSON via ZOD.
See `src/example1.js` for the code.

### Module-1.2: Prompting as an Engineering Skill
We covered why Prompting is important with an example of mcdonalds customer support chatbot
generating code to reverse linked list. We covered Prompt Injection and Delimiters: `src/example2.js`

## Practice Problems
### Module-1.1: LLM Application Fundamentals
1. Change temperature in `src/example1.js` and notice change in output.
2. Change Prompt (user query) and notice if its able to cater to complex queries as well.

### Module-1.2: Prompting as an Engineering Skill
1. `src/example3.js`: Add confidenceScore: z.number().min(0).max(1) to TicketMetadataSchema. Compare usage.completion_tokens with and without reasoningStepByStep so they see the exact token cost of reasoning.
2. `src/example4.js`: Move extractWithFewShot into a POST /api/tickets/triage endpoint so they see how the validated object (data.urgency, data.identifiedIssues) goes directly into an API response or Mongoose model without JSON.parse() or regex cleanup.