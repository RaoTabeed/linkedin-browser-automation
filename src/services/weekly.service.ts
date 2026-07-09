import { ChatGPTService }
  from "../chatgpt/chatgpt.service";

import { Post }
  from "../types/post";

import { PostGeneratorService }
  from "../post-generator/post-generator.service";

import { ImageGeneratorService }
  from "../image-generator/image-generator.service";

import { FileService }
  from "../storage/file.service";

export class WeeklyService {
  constructor(
    private gpt:
      ChatGPTService,
    private generator:
      PostGeneratorService,
    private images:
      ImageGeneratorService,
    private files:
      FileService
  ) {}

  async generateWeek() {
    const posts: Post[] =
      [];

    for (
      let i = 0;
      i < 7;
      i++
    ) {
      console.log(
        `Generating post ${i + 1}/7`
      );

      const post =
        await this.generator
          .generatePost();

      const imagePrompt =
        `
Generate an image for the following LinkedIn post.

${post.content}
`;

      const imagePath =
        await this.images
          .generateImage(
            imagePrompt,
            `post-${i + 1}`
          );

      post.imagePath =
        imagePath;

      post.status =
        "image-generated";

      post.generatedAt =
        Date.now();

      post.account =
        i < 5 ? 1 : 2;

      posts.push(
        post
      );

      await this.files
        .savePosts(
          posts
        );
    }

    return posts;
  }
}