# When an MCP tool is still the right choice, in Jacob's view

Jacob does not treat skills as a replacement for MCP everywhere. He sees an MCP tool as the right choice in three cases.

The first is reaching a live external system that needs authentication. A skill is instructions plus files, so it cannot hold an OAuth token for someone's Slack or Jira. MCP is the connection layer. As he puts it, MCP tells the agent what it can do, and skills tell it how to do it well, and the two work together.

The second is when access needs to be controlled per action. A typed tool with a schema gives the harness a point where it can ask for approval, log the call or block it, which an open-ended shell command does not.

The third is a small, stable tool set that is used often and is always relevant. A short list like that is fine to keep loaded.
