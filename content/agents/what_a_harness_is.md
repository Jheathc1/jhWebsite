# What an agent harness is, as Jacob explains it

Jacob explains an agent harness this way: the model only reads text and writes text, and the harness is everything around it that turns that into an agent. The harness runs the loop. It sends the model the conversation, carries out the tool calls the model asks for, returns the results, and repeats.

## What the harness controls

The harness also decides what goes into the context window: the system prompt, tool definitions, skill descriptions and files. It enforces permissions and approvals, manages the sandbox the agent works in, and handles long sessions.
