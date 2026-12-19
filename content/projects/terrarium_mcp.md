# Project: Terrarium MCP Server (personal)

The Terrarium MCP Server is a personal side project Jacob built outside of work, in his free time. It lets AI agents monitor and control a home terrarium. He built the Matter-over-Thread sensor and actuator automation for the tank's heat lamp and mister, with threshold-based triggers, and an MCP server on top so agents can read conditions and act on them. It is written in Python.

## Safety limits

The safety limits are enforced server-side in code rather than left to the model: duration caps, cooldowns, daily budgets, and failing closed when sensor readings are stale. Every agent action is audit-logged.

## Testing and operations

The server has mock, Home Assistant and Matter backends, more than 140 tests, Prometheus metrics, and continuous integration across Python 3.11 to 3.13.

## Challenges and what was hard

The hardest parts of the terrarium project were on the hardware side rather than the software. Jacob ran into hardware limitations and uneven firmware support, and because Matter is a fairly new standard, getting it working was a learning curve.
