import {
  ChatGPTService
} from "../chatgpt/chatgpt.service";

import {
  getPostPrompt
} from "../prompts/post.prompt";

import {
  Post
} from "../types/post";

export class PostGeneratorService {
  constructor(
    private gpt:
      ChatGPTService
  ) { }

  private extractJson(
    response: string
  ) {
    if (
      !response ||
      response.trim().length === 0
    ) {
      throw new Error(
        "ChatGPT returned empty post response."
      );
    }

    const clean =
      response
        .replace(
          /```json/gi,
          ""
        )
        .replace(
          /```/g,
          ""
        )
        .trim();

    const start =
      clean.indexOf(
        "{"
      );

    const end =
      clean.lastIndexOf(
        "}"
      );

    if (
      start === -1 ||
      end === -1 ||
      end <= start
    ) {
      throw new Error(
        `ChatGPT did not return valid JSON. Response was: ${clean}`
      );
    }

    return clean.slice(
      start,
      end + 1
    );
  }

  private parsePostResponse(
    response: string
  ) {
    const jsonText =
      this.extractJson(
        response
      );

    const data =
      JSON.parse(
        jsonText
      ) as {
        topic?: string;
        content?: string;
      };

    if (
      !data.topic ||
      data.topic.trim().length === 0
    ) {
      throw new Error(
        "ChatGPT JSON response is missing topic."
      );
    }

    if (
      !data.content ||
      data.content.trim().length === 0
    ) {
      throw new Error(
        "ChatGPT JSON response is missing content."
      );
    }

    return {
      topic:
        data.topic.trim(),

      content:
        data.content.trim()
    };
  }

  async generatePost():
    Promise<Post> {

    const response =
      await this.gpt.ask(
        getPostPrompt()
      );

    console.log(
      "Raw ChatGPT post response:"
    );

    console.log(
      response
    );

    const data =
      this.parsePostResponse(
        response
      );

    return {
      topic:
        data.topic,

      content:
        data.content,

      status:
        "post-generated",

      generatedAt:
        Date.now()
    };
  }
}