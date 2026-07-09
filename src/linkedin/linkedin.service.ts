import fs from "fs";

import {
  Page,
  Locator
} from "playwright";

import {
  BrowserService
} from "../browser/browser.service";

import {
  LINKEDIN_PROFILE
} from "../config/constants";

export class LinkedInService {
  private browser =
    new BrowserService();

  private page!: Page;

  private linkedinTimeZone =
    "America/New_York";

  async start() {
    this.page =
      await this.browser
        .start(
          LINKEDIN_PROFILE
        );

    await this.openHome();

    await this.waitForLogin();

    return this.page;
  }

  async openHome() {
    await this.page.goto(
      "https://www.linkedin.com/feed/",
      {
        waitUntil:
          "domcontentloaded",

        timeout:
          60000
      }
    );

    await this.page
      .waitForTimeout(
        3000
      );
  }

  private async isVisible(
    selector: string
  ) {
    const locator =
      this.page
        .locator(
          selector
        )
        .first();

    const count =
      await locator
        .count()
        .catch(
          () => 0
        );

    if (
      count === 0
    ) {
      return false;
    }

    return await locator
      .isVisible()
      .catch(
        () => false
      );
  }

  private async getBodyText() {
    const text =
      await this.page
        .locator(
          "body"
        )
        .innerText({
          timeout:
            3000
        })
        .catch(
          () => ""
        );

    return text
      .replace(
        /\s+/g,
        " "
      )
      .toLowerCase();
  }

  private async clearTextSelection() {
    await this.page
      .evaluate(
        () => {
          const selection =
            window.getSelection();

          if (
            selection
          ) {
            selection.removeAllRanges();
          }
        }
      )
      .catch(
        () => { }
      );
  }

  private async hasStartPostButton() {
    const selectors =
      [
        `button:has-text("Start a post")`,
        `div[role="button"]:has-text("Start a post")`,
        `span:has-text("Start a post")`,
        `button:has-text("Create a post")`,
        `div[role="button"]:has-text("Create a post")`,
        `.share-box-feed-entry__trigger`,
        `[data-control-name="share.sharebox_focus"]`
      ];

    for (
      const selector of selectors
    ) {
      if (
        await this.isVisible(
          selector
        )
      ) {
        return true;
      }
    }

    return false;
  }

  private async hasLoggedOutScreen() {
    const url =
      this.page
        .url()
        .toLowerCase();

    if (
      url.includes(
        "/login"
      ) ||
      url.includes(
        "/checkpoint"
      ) ||
      url.includes(
        "/uas/login"
      ) ||
      url.includes(
        "/authwall"
      )
    ) {
      return true;
    }

    const selectors =
      [
        `input[name="session_key"]`,
        `input[name="session_password"]`,
        `input[id="username"]`,
        `input[id="password"]`,
        `button:has-text("Sign in")`,
        `button:has-text("Agree & Join")`,
        `a:has-text("Join now")`,
        `button:has-text("Continue with Google")`,
        `button:has-text("Continue with Microsoft")`,
        `button:has-text("Continue with Apple")`
      ];

    for (
      const selector of selectors
    ) {
      if (
        await this.isVisible(
          selector
        )
      ) {
        return true;
      }
    }

    const body =
      await this.getBodyText();

    const hasLoginText =
      body.includes(
        "sign in"
      ) ||
      body.includes(
        "join now"
      ) ||
      body.includes(
        "continue with google"
      ) ||
      body.includes(
        "continue with microsoft"
      ) ||
      body.includes(
        "continue with apple"
      );

    const hasCredentialText =
      body.includes(
        "email or phone"
      ) ||
      body.includes(
        "password"
      ) ||
      body.includes(
        "forgot password"
      );

    return (
      hasLoginText &&
      hasCredentialText
    );
  }

  private async hasLoggedInNavigation() {
    const selectors =
      [
        `input[placeholder*="Search"]`,
        `input[aria-label*="Search"]`,
        `nav[aria-label*="Primary"]`,
        `.global-nav`,
        `.global-nav__content`,
        `.global-nav__me`,
        `button[aria-label*="View profile"]`,
        `button[aria-label*="Me"]`,
        `a[href*="/feed/"]`,
        `a[href*="/mynetwork/"]`,
        `a[href*="/jobs/"]`,
        `a[href*="/messaging/"]`,
        `a[href*="/notifications/"]`
      ];

    for (
      const selector of selectors
    ) {
      if (
        await this.isVisible(
          selector
        )
      ) {
        return true;
      }
    }

    const body =
      await this.getBodyText();

    const navWords =
      [
        "home",
        "my network",
        "jobs",
        "messaging",
        "notifications"
      ];

    let score =
      0;

    for (
      const word of navWords
    ) {
      if (
        body.includes(
          word
        )
      ) {
        score++;
      }
    }

    return score >= 3;
  }

  private async isLoggedInPage() {
    const url =
      this.page
        .url()
        .toLowerCase();

    const loggedInUrl =
      url.includes(
        "linkedin.com/feed"
      ) ||
      url.includes(
        "linkedin.com/in/"
      ) ||
      url.includes(
        "linkedin.com/mynetwork"
      ) ||
      url.includes(
        "linkedin.com/jobs"
      ) ||
      url.includes(
        "linkedin.com/messaging"
      ) ||
      url.includes(
        "linkedin.com/notifications"
      );

    const hasPostButton =
      await this.hasStartPostButton();

    const hasNav =
      await this.hasLoggedInNavigation();

    return (
      loggedInUrl ||
      hasPostButton ||
      hasNav
    );
  }

  async waitForLogin() {
    console.log(
      "Checking LinkedIn login..."
    );

    for (
      let i = 0;
      i < 120;
      i++
    ) {
      const url =
        this.page.url();

      console.log(
        "Current LinkedIn URL:",
        url
      );

      const loggedOut =
        await this.hasLoggedOutScreen();

      const loggedIn =
        await this.isLoggedInPage();

      if (
        !loggedOut &&
        loggedIn
      ) {
        console.log(
          "LinkedIn login detected."
        );

        return;
      }

      console.log(
        "Waiting for user to login to LinkedIn..."
      );

      await this.page
        .waitForTimeout(
          3000
        );
    }

    throw new Error(
      "LinkedIn login not detected."
    );
  }

  private async clickFirstAvailable(
    selectors: string[],
    timeout = 10000
  ) {
    for (
      const selector of selectors
    ) {
      const locator =
        this.page
          .locator(
            selector
          )
          .first();

      try {
        await locator
          .waitFor({
            state:
              "visible",

            timeout:
              timeout
          });

        await locator
          .click({
            timeout:
              timeout
          });

        return;
      }
      catch {
        continue;
      }
    }

    throw new Error(
      `Could not click any selector: ${selectors.join(", ")}`
    );
  }

  private async getEditor() {
    const selectors =
      [
        `div[role="textbox"][contenteditable="true"]`,
        `.ql-editor[contenteditable="true"]`,
        `div.contenteditable[contenteditable="true"]`
      ];

    for (
      const selector of selectors
    ) {
      const locator =
        this.page
          .locator(
            selector
          )
          .last();

      const count =
        await locator
          .count()
          .catch(
            () => 0
          );

      if (
        count === 0
      ) {
        continue;
      }

      try {
        await locator
          .waitFor({
            state:
              "visible",

            timeout:
              15000
          });

        return locator;
      }
      catch {
        continue;
      }
    }

    throw new Error(
      "LinkedIn post editor not found."
    );
  }

  private async writePostText(
    content: string
  ) {
    const editor =
      await this.getEditor();

    await editor
      .click();

    await this.page
      .keyboard
      .insertText(
        content
      );

    await this.page
      .waitForTimeout(
        2000
      );
  }

  private async finishImageEditorIfOpen() {
    console.log(
      "Checking LinkedIn image editor..."
    );

    await this.page
      .waitForTimeout(
        3000
      );

    const editorVisible =
      await this.page
        .locator(
          `text=Editor`
        )
        .first()
        .isVisible()
        .catch(
          () => false
        );

    const nextButton =
      this.page
        .locator(
          `button:has-text("Next")`
        )
        .last();

    const nextVisible =
      await nextButton
        .isVisible()
        .catch(
          () => false
        );

    if (
      editorVisible ||
      nextVisible
    ) {
      console.log(
        "Image editor detected. Clicking Next..."
      );

      await nextButton
        .click({
          timeout:
            10000
        });

      await this.page
        .waitForTimeout(
          5000
        );

      console.log(
        "Image editor closed."
      );
    }
    else {
      console.log(
        "Image editor not detected."
      );
    }
  }

  private async uploadImage(
    imagePath: string
  ) {
    if (
      !fs.existsSync(
        imagePath
      )
    ) {
      throw new Error(
        `Image not found: ${imagePath}`
      );
    }

    const mediaButtons =
      [
        `button[aria-label*="Add media"]`,
        `button[aria-label*="Media"]`,
        `button[aria-label*="Photo"]`,
        `button:has-text("Add media")`,
        `button:has-text("Media")`,
        `button:has-text("Photo")`
      ];

    let uploaded =
      false;

    for (
      const selector of mediaButtons
    ) {
      const locator =
        this.page
          .locator(
            selector
          )
          .first();

      const count =
        await locator
          .count()
          .catch(
            () => 0
          );

      if (
        count === 0
      ) {
        continue;
      }

      try {
        const chooserPromise =
          this.page
            .waitForEvent(
              "filechooser",
              {
                timeout:
                  8000
              }
            );

        await locator
          .click();

        const chooser =
          await chooserPromise;

        await chooser
          .setFiles(
            imagePath
          );

        uploaded =
          true;

        break;
      }
      catch {
        continue;
      }
    }

    if (
      !uploaded
    ) {
      const input =
        this.page
          .locator(
            `input[type="file"]`
          )
          .last();

      const count =
        await input
          .count()
          .catch(
            () => 0
          );

      if (
        count === 0
      ) {
        throw new Error(
          "LinkedIn image upload input not found."
        );
      }

      await input
        .setInputFiles(
          imagePath
        );

      uploaded =
        true;
    }

    if (
      !uploaded
    ) {
      throw new Error(
        "LinkedIn image upload failed."
      );
    }

    console.log(
      "Image uploaded to LinkedIn composer."
    );

    await this.page
      .waitForTimeout(
        5000
      );

    await this.finishImageEditorIfOpen();

    await this.page
      .waitForTimeout(
        5000
      );
  }

  private getSafeTimestamp(
    timestamp: number
  ) {
    const minLead =
      120 *
      60 *
      1000;

    const minimum =
      Date.now() +
      minLead;

    if (
      timestamp >
      minimum
    ) {
      return timestamp;
    }

    const step =
      15 *
      60 *
      1000;

    const safe =
      Math.ceil(
        minimum /
        step
      ) *
      step;

    console.log(
      "LinkedIn schedule time was too close. Moving it safely forward."
    );

    console.log(
      "Old time:",
      new Date(
        timestamp
      ).toString()
    );

    console.log(
      "New safe time:",
      new Date(
        safe
      ).toString()
    );

    return safe;
  }

  private getZonedParts(
    timestamp: number
  ) {
    const parts =
      new Intl
        .DateTimeFormat(
          "en-US",
          {
            timeZone:
              this.linkedinTimeZone,

            year:
              "numeric",

            month:
              "numeric",

            day:
              "numeric",

            hour:
              "numeric",

            minute:
              "2-digit",

            hour12:
              true
          }
        )
        .formatToParts(
          new Date(
            timestamp
          )
        );

    const get =
      (
        type: string
      ) =>
        parts.find(
          part =>
            part.type === type
        )?.value || "";

    return {
      month:
        get(
          "month"
        ),

      day:
        get(
          "day"
        ),

      year:
        get(
          "year"
        ),

      hour:
        get(
          "hour"
        ),

      minute:
        get(
          "minute"
        ),

      dayPeriod:
        get(
          "dayPeriod"
        )
    };
  }

  private getScheduleDateText(
    timestamp: number
  ) {
    const parts =
      this.getZonedParts(
        timestamp
      );

    return `${parts.month}/${parts.day}/${parts.year}`;
  }

  private getScheduleTimeText(
    timestamp: number
  ) {
    const parts =
      this.getZonedParts(
        timestamp
      );

    return `${parts.hour}:${parts.minute} ${parts.dayPeriod}`;
  }

  private async openScheduleDialog() {
    console.log(
      "Opening LinkedIn schedule dialog..."
    );

    await this.clickFirstAvailable(
      [
        `button[aria-label*="Schedule"]`,
        `button[aria-label*="schedule"]`,
        `button:has-text("Schedule")`
      ],
      10000
    );

    await this.page
      .waitForTimeout(
        2000
      );
  }

  private async getScheduleDialogText() {
    const dialog =
      this.page
        .locator(
          `div[role="dialog"]:has-text("Schedule post"), .artdeco-modal:has-text("Schedule post")`
        )
        .last();

    return await dialog
      .innerText()
      .catch(
        () => ""
      );
  }

  private async getScheduleInput(
    selectors: string[]
  ) {
    for (
      const selector of selectors
    ) {
      const inputs =
        this.page
          .locator(
            selector
          );

      const count =
        await inputs
          .count()
          .catch(
            () => 0
          );

      for (
        let i = 0;
        i < count;
        i++
      ) {
        const input =
          inputs.nth(
            i
          );

        const visible =
          await input
            .isVisible()
            .catch(
              () => false
            );

        if (
          visible
        ) {
          return input;
        }
      }
    }

    throw new Error(
      "LinkedIn schedule input not found."
    );
  }

  private async clickCalendarCancelButton() {
    console.log(
      "Clicking calendar Cancel button..."
    );

    const cancelButtons =
      this.page
        .locator(
          `button:has-text("Cancel")`
        );

    const count =
      await cancelButtons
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
        cancelButtons.nth(
          i
        );

      const visible =
        await button
          .isVisible()
          .catch(
            () => false
          );

      if (
        !visible
      ) {
        continue;
      }

      await button
        .click({
          force:
            true
        });

      await this.page
        .waitForTimeout(
          700
        );

      return;
    }

    throw new Error(
      "LinkedIn calendar Cancel button not found."
    );
  }

  private async typeIntoFocusedInput(
    input: Locator,
    value: string
  ) {
    await input
      .evaluate(
        (
          element: Element
        ) => {
          const inputElement =
            element as HTMLInputElement;

          inputElement.focus();

          inputElement.select();
        }
      );

    await input
      .press(
        "Backspace"
      )
      .catch(
        () => { }
      );

    await input
      .type(
        value,
        {
          delay:
            40
        }
      );

    await input
      .evaluate(
        (
          element: Element
        ) => {
          const inputElement =
            element as HTMLInputElement;

          inputElement.dispatchEvent(
            new Event(
              "input",
              {
                bubbles:
                  true
              }
            )
          );

          inputElement.dispatchEvent(
            new Event(
              "change",
              {
                bubbles:
                  true
              }
            )
          );
        }
      )
      .catch(
        () => { }
      );

    await this.clearTextSelection();

    await this.page
      .waitForTimeout(
        700
      );
  }

  private async clickAndTypeIntoInput(
    input: Locator,
    value: string
  ) {
    await input
      .click({
        force:
          true
      });

    await this.page
      .waitForTimeout(
        400
      );

    await this.typeIntoFocusedInput(
      input,
      value
    );
  }

  private async fillScheduleDate(
    timestamp: number
  ) {
    const dateText =
      this.getScheduleDateText(
        timestamp
      );

    console.log(
      `Typing LinkedIn schedule date: ${dateText}`
    );

    const dateInput =
      await this.getScheduleInput(
        [
          `div[role="dialog"]:has-text("Schedule post") input[aria-label*="Date"]`,
          `.artdeco-modal:has-text("Schedule post") input[aria-label*="Date"]`,
          `div[role="dialog"]:has-text("Schedule post") input[placeholder*="Date"]`,
          `.artdeco-modal:has-text("Schedule post") input[placeholder*="Date"]`
        ]
      );

    await dateInput
      .click({
        force:
          true
      });

    await this.page
      .waitForTimeout(
        800
      );

    await this.clickCalendarCancelButton();

    await this.typeIntoFocusedInput(
      dateInput,
      dateText
    );

    const currentValue =
      await dateInput
        .inputValue()
        .catch(
          () => ""
        );

    console.log(
      `LinkedIn date input current value: ${currentValue}`
    );
  }

  private async fillScheduleTime(
    timestamp: number
  ) {
    const timeText =
      this.getScheduleTimeText(
        timestamp
      );

    console.log(
      `Typing LinkedIn schedule time: ${timeText}`
    );

    const timeInput =
      await this.getScheduleInput(
        [
          `div[role="dialog"]:has-text("Schedule post") input[aria-label*="Time"]`,
          `.artdeco-modal:has-text("Schedule post") input[aria-label*="Time"]`,
          `div[role="dialog"]:has-text("Schedule post") input[placeholder*="Time"]`,
          `.artdeco-modal:has-text("Schedule post") input[placeholder*="Time"]`
        ]
      );

    await this.clickAndTypeIntoInput(
      timeInput,
      timeText
    );

    const currentValue =
      await timeInput
        .inputValue()
        .catch(
          () => ""
        );

    console.log(
      `LinkedIn time input current value: ${currentValue}`
    );
  }

  private async clickScheduleNextButton() {
    const dialog =
      this.page
        .locator(
          `div[role="dialog"]:has-text("Schedule post"), .artdeco-modal:has-text("Schedule post")`
        )
        .last();

    const nextButton =
      dialog
        .locator(
          `button:has-text("Next")`
        )
        .last();

    await nextButton
      .waitFor({
        state:
          "visible",

        timeout:
          10000
      });

    const disabled =
      await nextButton
        .isDisabled()
        .catch(
          () => true
        );

    if (
      disabled
    ) {
      throw new Error(
        "LinkedIn schedule Next button is disabled."
      );
    }

    await nextButton
      .click({
        force:
          true,

        timeout:
          10000
      });

    await this.page
      .waitForTimeout(
        2500
      );
  }

  private async confirmScheduleTimeDialog() {
    console.log(
      "Confirming LinkedIn schedule date and time..."
    );

    for (
      let attempt = 1;
      attempt <= 5;
      attempt++
    ) {
      const visible =
        await this.page
          .locator(
            `text=Schedule post`
          )
          .first()
          .isVisible()
          .catch(
            () => false
          );

      if (
        !visible
      ) {
        console.log(
          "LinkedIn schedule date/time confirmed."
        );

        return;
      }

      console.log(
        `Clicking schedule Next button attempt ${attempt}/5...`
      );

      await this.clickScheduleNextButton();

      if (
        attempt === 1
      ) {
        console.log(
          "First Next click done. Time dropdown should now be closed."
        );

        continue;
      }

      const text =
        await this.getScheduleDialogText();

      const lower =
        text.toLowerCase();

      if (
        lower.includes(
          "at least 10 minutes from now"
        )
      ) {
        throw new Error(
          "LinkedIn rejected schedule time because it is less than 10 minutes from now."
        );
      }

      const stillVisible =
        await this.page
          .locator(
            `text=Schedule post`
          )
          .first()
          .isVisible()
          .catch(
            () => false
          );

      if (
        !stillVisible
      ) {
        console.log(
          "LinkedIn schedule date/time confirmed."
        );

        return;
      }

      console.log(
        "Schedule dialog still visible. Clicking Next again if needed..."
      );
    }

    throw new Error(
      "LinkedIn schedule dialog did not close after clicking Next."
    );
  }

  private async setScheduleTime(
    timestamp: number
  ) {
    const safeTimestamp =
      this.getSafeTimestamp(
        timestamp
      );

    console.log(
      `LinkedIn schedule date text: ${this.getScheduleDateText(safeTimestamp)}`
    );

    console.log(
      `LinkedIn schedule time text: ${this.getScheduleTimeText(safeTimestamp)}`
    );

    await this.openScheduleDialog();

    await this.fillScheduleDate(
      safeTimestamp
    );

    await this.fillScheduleTime(
      safeTimestamp
    );

    await this.confirmScheduleTimeDialog();
  }

  private async clickScheduleSubmitButton() {
    console.log(
      "Clicking final LinkedIn Schedule button..."
    );

    await this.page
      .waitForTimeout(
        3000
      );

    const buttons =
      this.page
        .locator(
          `button:has-text("Schedule")`
        );

    const count =
      await buttons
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
        buttons.nth(
          i
        );

      const visible =
        await button
          .isVisible()
          .catch(
            () => false
          );

      if (
        !visible
      ) {
        continue;
      }

      const disabled =
        await button
          .isDisabled()
          .catch(
            () => true
          );

      if (
        disabled
      ) {
        continue;
      }

      await button
        .click({
          timeout:
            10000,

          force:
            true
        });

      await this.page
        .waitForTimeout(
          8000
        );

      const draftPopup =
        await this.page
          .locator(
            `text=Save this post as a draft?`
          )
          .first()
          .isVisible()
          .catch(
            () => false
          );

      if (
        draftPopup
      ) {
        throw new Error(
          "LinkedIn asked to save draft. The post was not scheduled."
        );
      }

      const scheduleDialogStillOpen =
        await this.page
          .locator(
            `text=Schedule post`
          )
          .first()
          .isVisible()
          .catch(
            () => false
          );

      if (
        scheduleDialogStillOpen
      ) {
        throw new Error(
          "LinkedIn schedule dialog is still open. The post was not scheduled."
        );
      }

      const editorStillOpen =
        await this.page
          .locator(
            `div[role="textbox"][contenteditable="true"]`
          )
          .last()
          .isVisible()
          .catch(
            () => false
          );

      if (
        editorStillOpen
      ) {
        throw new Error(
          "LinkedIn editor is still open. The post was not scheduled."
        );
      }

      console.log(
        "LinkedIn final schedule confirmed."
      );

      return;
    }

    throw new Error(
      "LinkedIn final Schedule button not found or disabled."
    );
  }

  private async clickStartPostComposer() {
    console.log(
      "Finding LinkedIn post composer button..."
    );

    await this.page
      .waitForTimeout(
        5000
      );

    await this.page
      .evaluate(
        () => {
          window.scrollTo(
            0,
            0
          );
        }
      )
      .catch(
        () => { }
      );

    await this.page
      .waitForTimeout(
        2000
      );

    const selectors =
      [
        `button[aria-label*="Start a post"]`,
        `button[aria-label*="Create a post"]`,
        `div[aria-label*="Start a post"]`,
        `div[aria-label*="Create a post"]`,
        `button:has-text("Start a post")`,
        `div[role="button"]:has-text("Start a post")`,
        `span:has-text("Start a post")`,
        `button:has-text("Create a post")`,
        `div[role="button"]:has-text("Create a post")`,
        `span:has-text("Create a post")`,
        `button:has-text("What do you want to talk about")`,
        `div[role="button"]:has-text("What do you want to talk about")`,
        `.share-box-feed-entry__trigger`,
        `.share-box-feed-entry__closed-share-box`,
        `.share-box-feed-entry__top-bar button`,
        `[data-control-name="share.sharebox_focus"]`
      ];

    for (
      const selector of selectors
    ) {
      const locator =
        this.page
          .locator(
            selector
          )
          .first();

      const count =
        await locator
          .count()
          .catch(
            () => 0
          );

      if (
        count === 0
      ) {
        continue;
      }

      const visible =
        await locator
          .isVisible()
          .catch(
            () => false
          );

      if (
        !visible
      ) {
        continue;
      }

      try {
        console.log(
          `Clicking composer selector: ${selector}`
        );

        await locator
          .click({
            timeout:
              10000
          });

        await this.page
          .waitForTimeout(
            3000
          );

        return;
      }
      catch {
        continue;
      }
    }

    console.log(
      "Normal selectors failed. Trying text fallback..."
    );

    const clicked =
      await this.page
        .evaluate(
          () => {
            const words =
              [
                "start a post",
                "create a post",
                "what do you want to talk about",
                "share a post"
              ];

            const elements =
              Array.from(
                document.querySelectorAll(
                  "button, div, span, a"
                )
              ) as HTMLElement[];

            for (
              const element of elements
            ) {
              const text =
                String(
                  element.innerText ||
                  element.textContent ||
                  element.getAttribute(
                    "aria-label"
                  ) ||
                  ""
                )
                  .replace(
                    /\s+/g,
                    " "
                  )
                  .toLowerCase();

              const matched =
                words.some(
                  word =>
                    text.includes(
                      word
                    )
                );

              if (
                !matched
              ) {
                continue;
              }

              const rect =
                element.getBoundingClientRect();

              if (
                rect.width <= 0 ||
                rect.height <= 0
              ) {
                continue;
              }

              const clickable =
                (
                  element.closest(
                    "button, [role='button'], a"
                  ) as HTMLElement | null
                ) ||
                element;

              clickable.click();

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
        "Composer opened using text fallback."
      );

      await this.page
        .waitForTimeout(
          3000
        );

      return;
    }

    const bodyText =
      await this.page
        .locator(
          "body"
        )
        .innerText({
          timeout:
            3000
        })
        .catch(
          () => ""
        );

    console.log(
      "LinkedIn page text preview:"
    );

    console.log(
      bodyText.slice(
        0,
        1000
      )
    );

    throw new Error(
      "LinkedIn post composer button not found."
    );
  }

  async schedulePost(
    content: string,
    imagePath: string,
    scheduledAt: number,
    dryRun: boolean
  ) {
    await this.openHome();

    await this.waitForLogin();

    console.log(
      "Opening LinkedIn post composer..."
    );

    await this.clickStartPostComposer();

    await this.page
      .waitForTimeout(
        3000
      );

    console.log(
      "Writing LinkedIn post text..."
    );

    await this.writePostText(
      content
    );

    console.log(
      "Uploading LinkedIn image..."
    );

    await this.uploadImage(
      imagePath
    );

    console.log(
      "Setting LinkedIn schedule time..."
    );

    await this.setScheduleTime(
      scheduledAt
    );

    if (
      dryRun
    ) {
      console.log(
        "DRY RUN enabled. Post prepared and schedule time selected, but not submitted."
      );

      await this.page
        .waitForTimeout(
          15000
        );

      return;
    }

    console.log(
      "Submitting scheduled LinkedIn post..."
    );

    await this.clickScheduleSubmitButton();

    await this.page
      .waitForTimeout(
        8000
      );

    console.log(
      "LinkedIn post scheduled successfully."
    );
  }

  async close() {
    await this.browser
      .close()
      .catch(
        () => { }
      );
  }
}