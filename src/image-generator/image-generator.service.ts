import fs from "fs";
import path from "path";

import {
  ChatGPTService
} from "../chatgpt/chatgpt.service";

export class ImageGeneratorService {
  constructor(
    private gpt:
      ChatGPTService
  ) { }

  private getImageId(
    url: string | null
  ) {
    if (
      !url
    ) {
      return null;
    }

    const match =
      url.match(
        /id=([^&]+)/
      );

    return match
      ? match[1]
      : url;
  }

  private async clickShowMore() {
    const page =
      this.gpt.getPage();

    const showMore =
      page.getByText(
        "Show more",
        {
          exact:
            true
        }
      );

    const count =
      await showMore
        .count()
        .catch(
          () => 0
        );

    if (
      count > 0
    ) {
      await showMore
        .first()
        .click()
        .catch(
          () => { }
        );

      await page.waitForTimeout(
        1000
      );
    }
  }

  private async scrollBottom() {
    const page =
      this.gpt.getPage();

    await this.gpt
      .goToLatestMessage()
      .catch(
        () => { }
      );

    await page
      .keyboard
      .press(
        "End"
      )
      .catch(
        () => { }
      );

    await page
      .waitForTimeout(
        300
      );

    await page
      .evaluate(
        () => {
          window.scrollTo(
            0,
            document.body.scrollHeight
          );

          const elements =
            Array.from(
              document.querySelectorAll(
                "main, div, section"
              )
            ) as HTMLElement[];

          for (
            const element of elements
          ) {
            const rect =
              element.getBoundingClientRect();

            if (
              rect.width <= 0 ||
              rect.height <= 0
            ) {
              continue;
            }

            const scrollable =
              element.scrollHeight >
              element.clientHeight + 100;

            if (
              scrollable
            ) {
              element.scrollTop =
                element.scrollHeight;
            }
          }
        }
      )
      .catch(
        () => { }
      );

    await page.waitForTimeout(
      500
    );
  }

  private async getExistingImageIds() {
    const page =
      this.gpt.getPage();

    await this.clickShowMore();

    await this.scrollBottom();

    const images =
      page.locator(
        'img[src*="backend-api"]'
      );

    const ids =
      new Set<string>();

    const count =
      await images
        .count()
        .catch(
          () => 0
        );

    for (
      let i = 0;
      i < count;
      i++
    ) {
      const src =
        await images
          .nth(
            i
          )
          .getAttribute(
            "src"
          )
          .catch(
            () => null
          );

      const id =
        this.getImageId(
          src
        );

      if (
        id
      ) {
        ids.add(
          id
        );
      }
    }

    return ids;
  }

  private async findNewestNewImage(
    oldImageIds: Set<string>
  ) {
    const page =
      this.gpt.getPage();

    await this.clickShowMore();

    await this.scrollBottom();

    const images =
      page.locator(
        'img[src*="backend-api"]'
      );

    const count =
      await images
        .count()
        .catch(
          () => 0
        );

    console.log(
      `Images found: ${count}`
    );

    for (
      let i = count - 1;
      i >= 0;
      i--
    ) {
      const src =
        await images
          .nth(
            i
          )
          .getAttribute(
            "src"
          )
          .catch(
            () => null
          );

      const id =
        this.getImageId(
          src
        );

      if (
        src &&
        id &&
        !oldImageIds.has(
          id
        )
      ) {
        console.log(
          "New image id found:",
          id
        );

        return src;
      }
    }

    return null;
  }

  private async checkChatGPTErrors() {
    const page =
      this.gpt.getPage();

    const pageText =
      (
        await page
          .locator(
            "body"
          )
          .innerText()
          .catch(
            () => ""
          )
      ).toLowerCase();

    const hasRedPopup =
      await page
        .locator(
          '[role="alert"]'
        )
        .count()
        .catch(
          () => 0
        );

    if (
      hasRedPopup > 0 &&
      (
        pageText.includes(
          "unable to upload"
        ) ||
        pageText.includes(
          "max 0 uploads"
        )
      )
    ) {
      throw new Error(
        "ChatGPT upload limit reached."
      );
    }

    if (
      pageText.includes(
        "free plan limit"
      ) ||
      pageText.includes(
        "image generations requests"
      ) ||
      pageText.includes(
        "create more images when the limit resets"
      )
    ) {
      throw new Error(
        "ChatGPT image generation limit reached."
      );
    }

    if (
      pageText.includes(
        "we experienced an error"
      ) ||
      pageText.includes(
        "wasn't able to generate the image"
      ) ||
      pageText.includes(
        "wasn’t able to generate the image"
      ) ||
      pageText.includes(
        "due to an error on my side"
      ) ||
      pageText.includes(
        "unable to generate the image"
      ) ||
      pageText.includes(
        "something went wrong"
      )
    ) {
      throw new Error(
        "ChatGPT image generation failed."
      );
    }
  }

  async generateImage(
    prompt: string,
    fileName: string
  ): Promise<string> {
    const page =
      this.gpt.getPage();

    await this.scrollBottom();

    const oldImageIds =
      await this.getExistingImageIds();

    console.log(
      "Existing image count:",
      oldImageIds.size
    );

    await this.gpt
      .sendPrompt(
        prompt
      );

    await this.scrollBottom();

    console.log(
      "Waiting for image generation..."
    );

    let newestImage:
      string | null =
      null;

    for (
      let i = 0;
      i < 30;
      i++
    ) {
      console.log(
        `Refresh ${i + 1}/30`
      );

      await page.waitForTimeout(
        10000
      );

      await this.scrollBottom();

      await this.checkChatGPTErrors();

      newestImage =
        await this.findNewestNewImage(
          oldImageIds
        );

      if (
        newestImage
      ) {
        console.log(
          "Newest new image:",
          newestImage
        );

        break;
      }

      await page.waitForTimeout(
        10000
      );

      try {
        await page.reload({
          waitUntil:
            "domcontentloaded"
        });
      }
      catch { }

      await page.waitForTimeout(
        5000
      );

      await this.scrollBottom();

      await this.checkChatGPTErrors();

      newestImage =
        await this.findNewestNewImage(
          oldImageIds
        );

      if (
        newestImage
      ) {
        console.log(
          "Newest new image:",
          newestImage
        );

        break;
      }

      console.log(
        "Current URL:",
        page.url()
      );
    }

    if (
      !newestImage
    ) {
      throw new Error(
        "Image generation timeout."
      );
    }

    console.log(
      "Downloading image..."
    );

    console.log(
      "Image URL:",
      newestImage
    );

    const response =
      await page.request.get(
        newestImage
      );

    if (
      !response.ok()
    ) {
      throw new Error(
        `Failed to download image. Status: ${response.status()}`
      );
    }

    const buffer =
      Buffer.from(
        await response.body()
      );

    const folder =
      "storage/images";

    if (
      !fs.existsSync(
        folder
      )
    ) {
      fs.mkdirSync(
        folder,
        {
          recursive:
            true
        }
      );
    }

    const imagePath =
      path.join(
        folder,
        `${fileName}.png`
      );

    fs.writeFileSync(
      imagePath,
      buffer
    );

    console.log(
      `Image saved: ${imagePath}`
    );

    return imagePath;
  }
}