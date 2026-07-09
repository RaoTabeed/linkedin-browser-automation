import {
  chromium,
  BrowserContext,
  Page
} from "playwright";

import fs from "fs";

export class BrowserService {
  private context!:
    BrowserContext;

  private page!: Page;

  async start(
    profilePath: string
  ) {
    if (
      !fs.existsSync(
        profilePath
      )
    ) {
      fs.mkdirSync(
        profilePath,
        {
          recursive: true
        }
      );
    }

    this.context =
  await chromium.launchPersistentContext(
    profilePath,
    {
      headless: false,

      locale: "en-US",

      timezoneId:
        "America/New_York",

      permissions: [
        "clipboard-read",
        "clipboard-write"
      ],

      viewport: null,

      args: [
        "--disable-blink-features=AutomationControlled",
        "--start-maximized"
      ]
    }
  );

    this.page =
      this.context.pages()[0] ??
      await this.context.newPage();

    return this.page;
  }

  getPage() {
    return this.page;
  }

  async close() {
    await this.context.close();
  }
}