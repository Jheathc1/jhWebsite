# Why Jacob replaced MCP tools with agent skills: the token cost

Jacob replaced many MCP tools with agent skills because of context cost. Most MCP clients load every tool definition into the context window up front, so the cost is paid on every turn, and it grows quickly as more servers are connected. There is a second cost too: every intermediate result from a tool flows back through the model, so moving a large result from one tool to the next means all of it passes through context, where a script would move it without the model ever reading it.

## How skills avoid that cost

With a skill, only its name and description are shown to the model at the start. The full instructions are read only when a task matches, and bundled scripts or reference files are read only when a step needs them. A skill can also tell the agent to write and run code in the sandbox, which keeps heavy data out of the context window altogether.

## Fewer tools, better tool choice

Jacob also points out that fewer loaded tools means better tool choice. With dozens of similar-looking tools, a model picks the wrong one more often.
