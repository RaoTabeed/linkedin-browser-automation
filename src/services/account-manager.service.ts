import { ChatSessionService }
  from "./chat-session.service";

import { ACCOUNT_LIMITS }
  from "../config/constants";

export class AccountManagerService {
  private sessions =
    new ChatSessionService();

  private getAccountKey(
    account: number
  ) {
    return `account${account}`;
  }

  private getToday() {
    return new Date()
      .toDateString();
  }

  getAvailableAccount() {
    const data =
      this.sessions
        .getSessions();

    for (
      let i = 0;
      i < ACCOUNT_LIMITS.length;
      i++
    ) {
      const account =
        i + 1;

      const key =
        this.getAccountKey(
          account
        );

      if (
        !data[key]
      ) {
        continue;
      }

      if (
        data[key]
          .imagesGeneratedThisWeek <
        ACCOUNT_LIMITS[i]
      ) {
        return account;
      }
    }

    throw new Error(
      "No ChatGPT account has remaining image capacity this week."
    );
  }

  incrementUsage(
    account: number
  ) {
    const data =
      this.sessions
        .getSessions();

    const key =
      this.getAccountKey(
        account
      );

    if (
      !data[key]
    ) {
      throw new Error(
        `Invalid account: ${account}`
      );
    }

    data[key]
      .imagesGeneratedThisWeek++;

    data[key]
      .lastGenerationDate =
      this.getToday();

    this.sessions
      .saveSessions(
        data
      );
  }

  resetWeek() {
    const data =
      this.sessions
        .getSessions();

    const today =
      this.getToday();

    for (
      let i = 0;
      i < ACCOUNT_LIMITS.length;
      i++
    ) {
      const account =
        i + 1;

      const key =
        this.getAccountKey(
          account
        );

      if (
        !data[key]
      ) {
        continue;
      }

      data[key]
        .imagesGeneratedThisWeek =
        0;

      data[key]
        .lastGenerationDate =
        today;
    }

    this.sessions
      .saveSessions(
        data
      );
  }

  checkForNewWeek() {
    const data =
      this.sessions
        .getSessions();

    const today =
      this.getToday();

    let shouldReset =
      false;

    for (
      let i = 0;
      i < ACCOUNT_LIMITS.length;
      i++
    ) {
      const account =
        i + 1;

      const key =
        this.getAccountKey(
          account
        );

      if (
        !data[key] ||
        data[key]
          .lastGenerationDate !==
        today
      ) {
        shouldReset =
          true;

        break;
      }
    }

    if (
      shouldReset
    ) {
      this.resetWeek();
    }
  }
}