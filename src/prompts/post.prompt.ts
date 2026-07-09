export function getPostPrompt() {
  return `
Generate ONE professional LinkedIn post.

Requirements:

- Topic related to:
  - Artificial Intelligence
  - Software Engineering
  - Programming
  - Technology

The content MUST include:

- strong hook
- educational content
- clear CTA
- 5 to 7 relevant hashtags at the end

Important:

- Put the CTA inside the content.
- Put hashtags inside the content.
- Do NOT return separate hashtags field.
- Do NOT return separate cta field.
- Return ONLY valid JSON.

Example:

{
  "topic": "AI Productivity",
  "content": "AI is changing how developers build software.\\n\\nModern tools can help generate code, write tests, explain bugs, and improve productivity.\\n\\nBut the real value comes from engineers who know how to guide AI with strong technical judgment.\\n\\nHow are you using AI in your development workflow?\\n\\n#ArtificialIntelligence #SoftwareEngineering #Programming #Technology #Developer"
}
`;
}