# How this site's question answering works

This site answers questions about Jacob with retrieval and an agent loop. His background is split into short passages, each embedded as a vector and stored in a vector database, and the 3D map on the page shows those passages projected down to three dimensions.

When a visitor asks a question, it is searched two ways at once, by meaning and by keyword, and the best passages go to a Claude model. The model also has a sheet of basic facts and a list of every passage, and it can search again or open a passage itself before it answers. Questions that are not about Jacob are declined, and each visitor has a rate limit and a token budget.
