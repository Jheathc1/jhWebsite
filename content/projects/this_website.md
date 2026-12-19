# Project: This portfolio website (personal, vector database and RAG)

This website is one of Jacob's personal projects, built outside of work. Instead of only listing his background, it lets visitors ask questions and answers them with retrieval-augmented generation (RAG).

His background is split into short passages, embedded with Voyage AI embeddings and stored in an Upstash Vector database. A question is embedded the same way, the nearest passages are retrieved by cosine similarity, and Claude Haiku writes the answer from those passages only.

## Guardrails and cost control

The site declines questions that are not about Jacob before any model call is made, using a similarity floor. It also rate-limits each visitor and enforces daily token budgets per visitor and for the whole site, tracked in Upstash Redis.

## 3D visualization and front end

The 3D map shows the real vector index: every point is a passage, placed by projecting its embedding to three dimensions with PCA, and each question lands in the same space with beams to the passages it retrieved. It is drawn with three.js and WebGL. The front end is React with GSAP animation, and the site runs on Vercel serverless functions.
