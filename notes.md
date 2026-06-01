Rate limit workarounds
f you add RAG (Retrieval-Augmented Generation) in the future to give the coach knowledge about specific workout routines or nutrition, do not query the LLM for repeated questions.

Use a tool like RedisVL or GPTCache.
If the user asks, "What is a Bulgarian Split Squat?", the system checks the cache first. If a similar question was asked recently, it returns the cached response instantly (0 API calls).
3. Future Fix: Debouncing and Queuing (Telegram Phase)
When you move to Sprint 3 (Telegram Migration), users might double-text or spam the bot.

Instead of triggering an agent loop for every single Telegram message, implement a debouncer.
Wait 5-10 seconds after a user's message. If they send another message, combine them into one single string and send that to Hermes. This halves your API usage for double-texters.
If you reach the 15 RPM limit, implement an Exponential Backoff queue in your Telegram gateway. The bot can reply: "Coach is thinking, give me a few seconds..." and retry the API call 10 seconds later without crashing.
4. Future Fix: Model Routing
For simple tasks (like checking if the user said "Yes" to confirm the plan), you don't need a heavy model with a 64k context window. You can route simple classification tasks to a local, free Ollama model (like gemma2:2b or llama3:8b), reserving the Gemini API strictly for complex plan generation and deep daily evaluations.