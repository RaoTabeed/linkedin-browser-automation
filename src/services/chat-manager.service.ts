import fs from "fs";

import { ChatGPTService }
  from "../chatgpt/chatgpt.service";

import { ChatSessionService }
  from "./chat-session.service";

import { ACCOUNT_LIMITS }
  from "../config/constants";

export class ChatManagerService {
  private sessions =
    new ChatSessionService();

  private gpt =
    new ChatGPTService();

  private getProfile(
    account: number
  ) {
    return `./profiles/chatgpt${account}`;
  }

  private isValidAccount(
    account: number
  ) {
    return (
      account >= 1 &&
      account <= ACCOUNT_LIMITS.length
    );
  }

  private isValidChatUrl(
    url: string
  ) {
    return url.includes(
      "/c/"
    );
  }

  async start(
    account: number
  ) {
    if (
      !this.isValidAccount(
        account
      )
    ) {
      throw new Error(
        `Invalid ChatGPT account: ${account}`
      );
    }

    const profile =
      this.getProfile(
        account
      );

    await this.gpt.start(
      profile
    );

    const session =
      this.sessions.getSession(
        account
      );

    if (
      session.chatUrl &&
      this.isValidChatUrl(
        session.chatUrl
      )
    ) {
      console.log(
        `Opening existing chat for account ${account}`
      );

      await this.gpt.openChat(
        session.chatUrl
      );
    }
    else {
      if (
        session.chatUrl &&
        !this.isValidChatUrl(
          session.chatUrl
        )
      ) {
        console.log(
          `Invalid chat URL found for account ${account}. Clearing it.`
        );

        session.chatUrl =
          "";

        session.styleInitialized =
          false;

        this.sessions.saveSession(
          account,
          session
        );
      }

      console.log(
        `Creating first chat for account ${account}`
      );

      await this.gpt.openHome();
    }
  }

  async initializeStyle(
    account: number,
    styleImagePath: string
  ) {
    if (
      !this.isValidAccount(
        account
      )
    ) {
      throw new Error(
        `Invalid ChatGPT account: ${account}`
      );
    }

    const session =
      this.sessions.getSession(
        account
      );

    if (
      session.styleInitialized &&
      session.chatUrl &&
      this.isValidChatUrl(
        session.chatUrl
      )
    ) {
      console.log(
        `Style already initialized for account ${account}.`
      );

      return;
    }

    if (
      !fs.existsSync(
        styleImagePath
      )
    ) {
      throw new Error(
        "Style image not found."
      );
    }

    console.log(
      `Initializing style for account ${account}`
    );

    await this.gpt
      .initializeStyle(
        styleImagePath
      );

    const latestUrl =
      await this.gpt
        .getCurrentChatUrl()
        .catch(
          () => ""
        );

    if (
      this.isValidChatUrl(
        latestUrl
      )
    ) {
      session.chatUrl =
        latestUrl;
    }

    session.styleInitialized =
      true;

    this.sessions
      .saveSession(
        account,
        session
      );
  }

  getGPT() {
    return this.gpt;
  }

  async close() {
    await this.gpt
      .close()
      .catch(
        () => { }
      );

    this.gpt =
      new ChatGPTService();
  }

  saveChatUrl(
    account: number,
    url: string
  ) {
    if (
      !this.isValidAccount(
        account
      )
    ) {
      throw new Error(
        `Invalid ChatGPT account: ${account}`
      );
    }

    const session =
      this.sessions.getSession(
        account
      );

    if (
      url === ""
    ) {
      session.chatUrl =
        "";

      session.styleInitialized =
        false;

      this.sessions
        .saveSession(
          account,
          session
        );

      return;
    }

    if (
      !this.isValidChatUrl(
        url
      )
    ) {
      console.log(
        `Not saving invalid chat URL for account ${account}: ${url}`
      );

      return;
    }

    session.chatUrl =
      url;

    this.sessions
      .saveSession(
        account,
        session
      );
  }

  markStyleNotInitialized(
    account: number
  ) {
    const session =
      this.sessions.getSession(
        account
      );

    session.styleInitialized =
      false;

    this.sessions.saveSession(
      account,
      session
    );
  }
}