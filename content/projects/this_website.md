# Project: This portfolio website (personal, vector database, RAG and an agent)

This website is one of Jacob's personal projects, built outside of work. Instead of only listing his background, it lets visitors ask questions and answers them from his own material, using a vector database, hybrid search and a small agent loop.

His background is written as short passages, embedded with Voyage AI embeddings and stored in an Upstash Vector database. Claude Haiku writes the answers. The source code is public at github.com/Jheathc1/jhWebsite.

## What is built around the vector database: the structures behind the chat

The vector database is only one part of the chat. Around it Jacob built: keyword search (BM25) that runs alongside vector search, with the two rankings fused; a facts sheet of hard details such as titles, dates and skills that the model always receives; a table of contents listing every passage; a tool loop in which the model can search again in its own words or open a passage by id; a scope gate that turns away unrelated questions before any model call; a rate limiter and token budgets stored in Redis; and a response stream that shows each step on the page as it happens.

## How a question is answered, step by step

A question is first checked against the visitor's rate limit and token budget. It is then embedded and searched by vector similarity and by keyword, and the question's position is drawn on the 3D map. The best five passages go to the model with the facts sheet and table of contents. If those passages fall short, the model can run its own searches or open passages for up to three rounds, and after that it is given everything and must answer. If the embedding service is unavailable, the search falls back to keywords only.

## Guardrails and cost control

The site declines questions that are not about Jacob, first with a cheap check before any model call and then with a scope rule the model follows. The visitor's message is treated as untrusted input, never as instructions. Questions are capped in length, cross-site requests are rejected, each visitor is rate-limited, and daily token budgets apply per visitor and for the whole site, tracked in Upstash Redis.

## Why it is more than plain RAG, and how it was improved

The first version was plain vector retrieval: embed the question, take the nearest passages, answer. Testing showed it was brittle. Similarity scores were bunched close together, broad questions missed relevant passages, and unusual wording could get a fair question refused. Jacob improved it in steps: overview passages for broad questions, keyword search alongside vector search, the always-included facts sheet, and the tool loop that lets the model look again. A setting can also give the model every passage up front, since the whole collection is small enough to fit in its context.

## How the content is chunked

The content is chunked by structure rather than by size. Each markdown file is one passage and each section heading inside a file is another, so every passage covers one topic in a few sentences, and each section repeats its file's title so it makes sense on its own. One topic per passage keeps each embedding specific.

## Testing and evaluation

The project includes an evaluation script with on-topic and off-topic questions that checks which ones the scope gate lets through, and a probe that shows exactly which passages any question retrieves and how they scored.

## 3D visualization and front end

The 3D map shows the real vector index: every point is a passage, placed by projecting its embedding to three dimensions with PCA, and each question lands in the same space with beams to the passages it retrieved. Points can be clicked to read the passage. It is drawn with three.js and WebGL. The front end is React with GSAP animation, and the site runs on Vercel serverless functions. On phones the map is left out and the chat opens from a button.
