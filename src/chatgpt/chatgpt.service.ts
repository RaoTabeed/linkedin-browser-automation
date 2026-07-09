import {
  Locator
} from "playwright";

import {
  BrowserService
} from "../browser/browser.service";

import {
  PROFILES
} from "../config/profiles";

export class ChatGPTService {
  private browser =
    new BrowserService();

  async start(
    profile =
      PROFILES.CHATGPT_1
  ) {
    await this.browser.start(
      profile
    );

    await this.openHome();

    console.log(
      "Checking ChatGPT login..."
    );

    await this.waitForLogin();
  }

  private get page() {
    return this.browser.getPage();
  }

  getPage() {
    return this.page;
  }

  async waitForLogin() {
    const start =
      Date.now();

    while (
      true
    ) {
      const body =
        (
          await this.page.textContent(
            "body"
          )
        )?.toLowerCase() || "";

      const hasTextarea =
        await this.page
          .locator(
            "#prompt-textarea"
          )
          .count();

      const hasLogin =
        body.includes(
          "log in"
        );

      const hasSignup =
        body.includes(
          "sign up"
        );

      const hasGoogle =
        body.includes(
          "continue with google"
        );

      const hasMicrosoft =
        body.includes(
          "continue with microsoft"
        );

      const loginScreen =
        hasLogin ||
        hasSignup ||
        hasGoogle ||
        hasMicrosoft;

      if (
        hasTextarea > 0 &&
        !loginScreen
      ) {
        console.log(
          "ChatGPT login detected."
        );

        return;
      }

      console.log(
        "Waiting for user to login to ChatGPT..."
      );

      if (
        Date.now() - start >
        5 * 60 * 1000
      ) {
        throw new Error(
          "ChatGPT login timeout."
        );
      }

      await this.page.waitForTimeout(
        5000
      );
    }
  }

  private normalizeText(
    value: string
  ) {
    return value
      .replace(
        /\s+/g,
        " "
      )
      .trim()
      .toLowerCase();
  }

  private async getTextarea() {
    const textarea =
      this.page.locator(
        "#prompt-textarea"
      );

    await textarea.waitFor({
      state:
        "visible",

      timeout:
        60000
    });

    return textarea;
  }

  private async getPromptText() {
    const textarea =
      this.page.locator(
        "#prompt-textarea"
      );

    const text =
      await textarea
        .innerText()
        .catch(
          async () =>
            await textarea.inputValue()
        )
        .catch(
          () => ""
        );

    return text.trim();
  }

  async goToLatestMessage() {
    await this.page
      .keyboard
      .press(
        "End"
      )
      .catch(
        () => { }
      );

    await this.page
      .waitForTimeout(
        150
      );

    await this.page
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

    await this.page
      .waitForTimeout(
        250
      );

    const clicked =
      await this.page
        .evaluate(
          () => {
            const buttons =
              Array.from(
                document.querySelectorAll(
                  "button, div[role='button']"
                )
              ) as HTMLElement[];

            for (
              const button of buttons
            ) {
              const text =
                String(
                  button.getAttribute(
                    "aria-label"
                  ) ||
                  button.innerText ||
                  button.textContent ||
                  ""
                )
                  .replace(
                    /\s+/g,
                    " "
                  )
                  .toLowerCase();

              const matched =
                text.includes(
                  "scroll to bottom"
                ) ||
                text.includes(
                  "jump to latest"
                ) ||
                text.includes(
                  "go to latest"
                ) ||
                text.includes(
                  "new messages"
                );

              if (
                !matched
              ) {
                continue;
              }

              const rect =
                button.getBoundingClientRect();

              if (
                rect.width <= 0 ||
                rect.height <= 0
              ) {
                continue;
              }

              button.click();

              return true;
            }

            return false;
          }
        )
        .catch(
          () => false
        );

    if (
      clicked
    ) {
      console.log(
        "Clicked ChatGPT jump-to-latest button."
      );

      await this.page
        .waitForTimeout(
          500
        );
    }

    await this.page
      .keyboard
      .press(
        "End"
      )
      .catch(
        () => { }
      );

    await this.page
      .waitForTimeout(
        150
      );
  }

  private async clickSendButton(
    textarea: Locator
  ) {
    const sendButton =
      this.page.locator(
        'button[data-testid="send-button"], button[data-testid="composer-submit-button"], button[aria-label="Send prompt"], button[aria-label*="Send"]'
      );

    const count =
      await sendButton
        .count()
        .catch(
          () => 0
        );

    for (
      let i = count - 1;
      i >= 0;
      i--
    ) {
      const button =
        sendButton.nth(
          i
        );

      const visible =
        await button
          .isVisible()
          .catch(
            () => false
          );

      const enabled =
        await button
          .isEnabled()
          .catch(
            () => false
          );

      if (
        visible &&
        enabled
      ) {
        await button.click({
          timeout:
            5000
        });

        console.log(
          "Send button clicked..."
        );

        return;
      }
    }

    await textarea.press(
      "Enter"
    );

    console.log(
      "Enter pressed..."
    );
  }

  private async submitPrompt(
    prompt: string
  ) {
    await this.goToLatestMessage();

    const userMessages =
      this.page.locator(
        '[data-message-author-role="user"]'
      );

    const userCountBefore =
      await userMessages
        .count()
        .catch(
          () => 0
        );

    const textarea =
      await this.getTextarea();

    await textarea.click();

    await textarea.fill(
      ""
    );

    await this.page.waitForTimeout(
      500
    );

    await textarea.fill(
      prompt
    );

    await this.page.waitForTimeout(
      1000
    );

    const promptKey =
      this.normalizeText(
        prompt
      ).slice(
        0,
        40
      );

    await this.clickSendButton(
      textarea
    );

    await this.page
      .waitForFunction(
        (
          data: {
            userCountBefore: number;
            promptKey: string;
          }
        ) => {
          const userCount =
            document.querySelectorAll(
              '[data-message-author-role="user"]'
            ).length;

          const box =
            document.querySelector(
              "#prompt-textarea"
            );

          const boxText =
            (
              box?.textContent || ""
            )
              .replace(
                /\s+/g,
                " "
              )
              .trim()
              .toLowerCase();

          return (
            userCount >
              data.userCountBefore ||
            !boxText.includes(
              data.promptKey
            )
          );
        },
        {
          userCountBefore,
          promptKey
        },
        {
          timeout:
            15000
        }
      )
      .catch(
        async () => {
          console.log(
            "Prompt still appears in input. Retrying send..."
          );

          const freshTextarea =
            await this.getTextarea();

          await this.clickSendButton(
            freshTextarea
          );

          await this.page.waitForTimeout(
            5000
          );
        }
      );

    const finalText =
      this.normalizeText(
        await this.getPromptText()
      );

    if (
      promptKey.length > 0 &&
      finalText.includes(
        promptKey
      )
    ) {
      throw new Error(
        "ChatGPT prompt was not sent. Prompt is still in input box."
      );
    }

    console.log(
      "Prompt sent..."
    );

    await this.goToLatestMessage();
  }

  private async isGenerating() {
    const stopVisible =
      await this.page
        .locator(
          'button[aria-label*="Stop"], button:has-text("Stop generating"), button[data-testid*="stop"]'
        )
        .first()
        .isVisible()
        .catch(
          () => false
        );

    return stopVisible;
  }

  private async getAssistantCount() {
    await this.goToLatestMessage();

    const count =
      await this.page
        .locator(
          '[data-message-author-role="assistant"]'
        )
        .count()
        .catch(
          () => 0
        );

    return count;
  }

  private async waitForNewAssistantMessage(
    before: number
  ) {
    const start =
      Date.now();

    const timeout =
      5 * 60 * 1000;

    while (
      true
    ) {
      await this.goToLatestMessage();

      const current =
        await this.page
          .locator(
            '[data-message-author-role="assistant"]'
          )
          .count()
          .catch(
            () => 0
          );

      if (
        current >
        before
      ) {
        return;
      }

      if (
        Date.now() - start >
        timeout
      ) {
        throw new Error(
          "ChatGPT response was generated but bot could not detect a new assistant message within timeout."
        );
      }

      console.log(
        "Waiting for new ChatGPT assistant message..."
      );

      await this.page
        .waitForTimeout(
          3000
        );
    }
  }

  private async getLastAssistantText(
    skipScroll = false
  ) {
    if (
      !skipScroll
    ) {
      await this.goToLatestMessage();
    }

    const responses =
      this.page.locator(
        '[data-message-author-role="assistant"]'
      );

    const count =
      await responses
        .count()
        .catch(
          () => 0
        );

    if (
      count === 0
    ) {
      return "";
    }

    const last =
      responses.nth(
        count - 1
      );

    const text =
      await last
        .innerText({
          timeout:
            30000
        })
        .catch(
          () => ""
        );

    return text.trim();
  }

  private getJsonFromText(
    text: string
  ) {
    const clean =
      text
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
      return null;
    }

    return clean.slice(
      start,
      end + 1
    );
  }

  private isValidPostJson(
    text: string
  ) {
    try {
      const jsonText =
        this.getJsonFromText(
          text
        );

      if (
        !jsonText
      ) {
        return false;
      }

      const data =
        JSON.parse(
          jsonText
        ) as {
          topic?: string;
          content?: string;
        };

      return Boolean(
        data.topic &&
        data.content
      );
    }
    catch {
      return false;
    }
  }

  private async waitForResponseFinished() {
    const start =
      Date.now();

    const timeout =
      5 * 60 * 1000;

    let lastText =
      "";

    let stableCount =
      0;

    while (
      true
    ) {
      await this.goToLatestMessage();

      const generating =
        await this.isGenerating();

      const currentText =
        await this.getLastAssistantText(
          true
        );

      if (
        this.isValidPostJson(
          currentText
        )
      ) {
        console.log(
          "Valid JSON response detected quickly."
        );

        return;
      }

      if (
        currentText.length > 0 &&
        currentText === lastText &&
        !generating
      ) {
        stableCount++;
      }
      else {
        stableCount =
          0;
      }

      lastText =
        currentText;

      if (
        stableCount >= 2
      ) {
        return;
      }

      if (
        Date.now() - start >
        timeout
      ) {
        console.log(
          "Response finish wait timeout. Using latest visible response."
        );

        return;
      }

      await this.page
        .waitForTimeout(
          1000
        );
    }
  }

  async ask(
    prompt: string
  ): Promise<string> {
    await this.goToLatestMessage();

    const before =
      await this.getAssistantCount();

    await this.submitPrompt(
      prompt
    );

    await this.goToLatestMessage();

    await this.waitForNewAssistantMessage(
      before
    );

    await this.waitForResponseFinished();

    await this.goToLatestMessage();

    const response =
      await this.getLastAssistantText(
        true
      );

    if (
      !response ||
      response.trim().length === 0
    ) {
      throw new Error(
        "ChatGPT response detected, but response text was empty."
      );
    }

    return response;
  }

  async sendPrompt(
    prompt: string
  ) {
    await this.submitPrompt(
      prompt
    );
  }

  async uploadImage(
    imagePath: string
  ) {
    await this.goToLatestMessage();

    const input =
      this.page.getByTestId(
        "upload-photos-input"
      );

    await input.setInputFiles(
      imagePath
    );

    await this.page.waitForTimeout(
      3000
    );

    const body =
      (
        await this.page.textContent(
          "body"
        )
      )?.toLowerCase() || "";

    if (
      body.includes(
        "max 0 uploads"
      ) ||
      body.includes(
        "unable to upload"
      )
    ) {
      throw new Error(
        "ChatGPT upload limit reached."
      );
    }

    console.log(
      "Style image uploaded."
    );

    await this.goToLatestMessage();
  }

  async initializeStyle(
    imagePath: string
  ) {
    await this.uploadImage(
      imagePath
    );

    console.log(
      "Style image uploaded."
    );

    const prompt = `
Use the uploaded image as the style reference for all future images in this conversation.

Keep:
- colors
- illustration style
- branding

Do not copy the content of the image.
Only copy the visual style.

In response,
Reply only with:
OK
`;

    await this.sendPrompt(
      prompt
    );

    await this.page.waitForTimeout(
      10000
    );

    await this.goToLatestMessage();

    console.log(
      "Style initialized."
    );
  }

  async openHome() {
    await this.page.goto(
      "https://chatgpt.com",
      {
        waitUntil:
          "networkidle"
      }
    );

    await this.page.waitForTimeout(
      2000
    );

    await this.goToLatestMessage()
      .catch(
        () => { }
      );
  }

  async reload() {
    await this.page.reload({
      waitUntil:
        "networkidle"
    });

    await this.page.waitForTimeout(
      2000
    );

    await this.goToLatestMessage()
      .catch(
        () => { }
      );
  }

  async openChat(
    url: string
  ) {
    await this.page.goto(
      url,
      {
        waitUntil:
          "networkidle"
      }
    );

    await this.page.waitForTimeout(
      2000
    );

    await this.goToLatestMessage()
      .catch(
        () => { }
      );
  }

  async getCurrentChatUrl() {
    for (
      let i = 0;
      i < 30;
      i++
    ) {
      const url =
        this.page.url();

      console.log(
        "Current URL:",
        url
      );

      if (
        url.includes(
          "/c/"
        )
      ) {
        return url;
      }

      await this.page.waitForTimeout(
        1000
      );
    }

    return this.page.url();
  }

  async createNewChat() {
    await this.page.goto(
      "https://chatgpt.com",
      {
        waitUntil:
          "networkidle"
      }
    );

    await this.page.waitForTimeout(
      3000
    );

    await this.goToLatestMessage()
      .catch(
        () => { }
      );
  }

  async close() {
    await this.browser.close();
  }
}