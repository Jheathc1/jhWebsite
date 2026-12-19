# What engineers get wrong when they first write agent skills

From coaching engineers on writing their own skills, Jacob sees the same mistakes repeatedly.

Vague descriptions. The description is the only part of a skill that is always loaded, so it decides whether the skill is ever used. "Helps with reports" will not trigger. A good description names concrete triggers and says when not to use the skill.

Putting everything in one file. The main skill file should hold the core procedure, with large reference material moved into separate files it points to, so the model reads them only when a step needs them.

## More common skill mistakes

Writing prose where a script belongs. Deterministic work such as parsing, validating or converting formats should be a script the skill runs, not a description the model is trusted to follow by hand every time.

Explaining what the model already knows. What a skill should add is the organization-specific part: its conventions, its edge cases and what has gone wrong before.

Assuming it is the only skill loaded. Several skills can be active at once, so a skill that says "always format output as X" can collide with another.
