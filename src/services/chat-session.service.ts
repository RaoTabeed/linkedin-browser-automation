import fs from "fs";
import path from "path";

import { ACCOUNT_LIMITS }
  from "../config/constants";

type ChatSession = {
  account: number;
  chatUrl: string;
  imagesGeneratedThisWeek: number;
  styleInitialized: boolean;
  lastGenerationDate: string;
};

type ChatSessions = {
  [key: string]: ChatSession;
};

export class ChatSessionService {
  private file =
    "src/storage/chat-sessions.json";

  private getKey(
    account: number
  ) {
    return `account${account}`;
  }

  private createSession(
    account: number
  ): ChatSession {
    return {
      account:
        account,

      chatUrl:
        "",

      imagesGeneratedThisWeek:
        0,

      styleInitialized:
        false,

      lastGenerationDate:
        ""
    };
  }

  private getDefaultSessions() {
    const sessions: ChatSessions =
      {};

    for (
      let i = 0;
      i < ACCOUNT_LIMITS.length;
      i++
    ) {
      const account =
        i + 1;

      const key =
        this.getKey(
          account
        );

      sessions[key] =
        this.createSession(
          account
        );
    }

    return sessions;
  }

  private ensureFolder() {
    const folder =
      path.dirname(
        this.file
      );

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
  }

  getSessions() {
    let sessions: ChatSessions =
      this.getDefaultSessions();

    if (
      fs.existsSync(
        this.file
      )
    ) {
      try {
        const saved =
          JSON.parse(
            fs.readFileSync(
              this.file,
              "utf8"
            )
          );

        sessions = {
          ...sessions,
          ...saved
        };
      }
      catch {
        sessions =
          this.getDefaultSessions();
      }
    }

    for (
      let i = 0;
      i < ACCOUNT_LIMITS.length;
      i++
    ) {
      const account =
        i + 1;

      const key =
        this.getKey(
          account
        );

      if (
        !sessions[key]
      ) {
        sessions[key] =
          this.createSession(
            account
          );
      }

      sessions[key].account =
        account;

      sessions[key].chatUrl =
        sessions[key].chatUrl || "";

      sessions[key].imagesGeneratedThisWeek =
        sessions[key].imagesGeneratedThisWeek || 0;

      sessions[key].styleInitialized =
        Boolean(
          sessions[key].styleInitialized
        );

      sessions[key].lastGenerationDate =
        sessions[key].lastGenerationDate || "";
    }

    this.saveSessions(
      sessions
    );

    return sessions;
  }

  getSession(
    account: number
  ) {
    const sessions =
      this.getSessions();

    const key =
      this.getKey(
        account
      );

    if (
      !sessions[key]
    ) {
      sessions[key] =
        this.createSession(
          account
        );

      this.saveSessions(
        sessions
      );
    }

    return sessions[key];
  }

  saveSession(
    account: number,
    session: ChatSession
  ) {
    const sessions =
      this.getSessions();

    const key =
      this.getKey(
        account
      );

    sessions[key] =
      session;

    this.saveSessions(
      sessions
    );
  }

  saveSessions(
    sessions: ChatSessions
  ) {
    this.ensureFolder();

    fs.writeFileSync(
      this.file,
      JSON.stringify(
        sessions,
        null,
        2
      )
    );
  }
}