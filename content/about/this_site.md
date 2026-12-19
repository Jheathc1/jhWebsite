# How this site's question answering works

This site answers questions about Jacob using retrieval. His background is split into short passages, each passage is embedded as a vector and stored in a vector database, and the 3D map on the page shows those passages projected down to three dimensions.

When a visitor asks a question, the question is embedded the same way, the closest passages are retrieved, and a Claude model writes an answer using only those passages. Questions that are not about Jacob are declined before any model call is made, and each visitor has a token budget.
