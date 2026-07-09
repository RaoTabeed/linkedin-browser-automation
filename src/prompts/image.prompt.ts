export function getImagePrompt(
  post: string
) {
  return `
For the following LinkedIn post, generate ONE professional image.

The image should:
- image size should be portrait, 4:5 aspect ratio
- perfectly represent the post
- be suitable for LinkedIn
- use the uploaded reference image style
- be modern
- be professional
-- do not include hashtags in imgaes, write less text like professional linkedin post
Post:

${post}

Generate the image.
`;
}