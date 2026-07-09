import "dotenv/config";

import { WeeklyGenerationService }
  from "./services/weekly-generation.service";

import { ChatManagerService }
  from "./services/chat-manager.service";

import { AccountManagerService }
  from "./services/account-manager.service";

import { SchedulerService }
  from "./scheduler/scheduler.service";

import { FileService }
  from "./storage/file.service";

import { EmailService }
  from "./notifications/email.service";

import { LinkedInPublisherService }
  from "./linkedin/linkedin-publisher.service";

import {
  LINKEDIN_AUTO_SCHEDULE
} from "./config/constants";

async function wait(
  ms: number
) {
  await new Promise(
    resolve =>
      setTimeout(
        resolve,
        ms
      )
  );
}

function isLinkedInScheduled(
  post: any
) {
  return (
    post.status ===
      "linkedin-scheduled" ||
    post.linkedinStatus ===
      "scheduled" ||
    Boolean(
      post.linkedinScheduledAt
    )
  );
}

function isGeneratedPost(
  post: any
) {
  return Boolean(
    post &&
    post.content &&
    post.imagePath
  );
}

function applyScheduleToPosts(
  posts: any[],
  dates: any[]
) {
  posts.forEach(
    (
      post,
      index
    ) => {
      if (
        !isGeneratedPost(
          post
        )
      ) {
        return;
      }

      if (
        isLinkedInScheduled(
          post
        )
      ) {
        return;
      }

      post.scheduledAt =
        dates[index]
          .timestamp;

      post.scheduledDate =
        dates[index]
          .displayDate;

      post.status =
        "scheduled";

      if (
        post.linkedinStatus ===
          "failed"
      ) {
        post.linkedinStatus =
          "pending";
      }

      if (
        post.linkedinError
      ) {
        post.linkedinError =
          "";
      }
    }
  );
}

function getErrorMessage(
  error: any
) {
  if (
    error instanceof Error
  ) {
    return error.stack ||
      error.message;
  }

  return String(
    error
  );
}

async function main() {
  const emailService =
    new EmailService();

  let lastError: any =
    null;

  let emailAlreadySent =
    false;

  for (
    let attempt = 1;
    attempt <= 3;
    attempt++
  ) {
    try {
      console.log(
        `\n========== ATTEMPT ${attempt}/3 ==========\n`
      );

      console.log(
        "Starting LinkedIn automation..."
      );

      const accountManager =
        new AccountManagerService();

      accountManager
        .checkForNewWeek();

      const chatManager =
        new ChatManagerService();

      const weeklyGenerator =
        new WeeklyGenerationService(
          chatManager
        );

      const scheduler =
        new SchedulerService();

      const fileService =
        new FileService();

      console.log(
        "Generating weekly content..."
      );

      const posts =
        await weeklyGenerator
          .generateWeek();

      console.log(
        `${posts.length} posts generated`
      );

      console.log(
        "Generating schedule..."
      );

      const dates =
        scheduler
          .generateSchedule();

      if (
        posts.length !==
        dates.length
      ) {
        throw new Error(
          `Posts (${posts.length}) and schedule (${dates.length}) length mismatch.`
        );
      }

      applyScheduleToPosts(
        posts,
        dates
      );

      await fileService
        .savePosts(
          posts
        );

      console.log(
        "Posts saved successfully."
      );

      const saved =
        await fileService
          .loadPosts();

      console.log(
        "Saved posts count:",
        saved.length
      );

      if (
        LINKEDIN_AUTO_SCHEDULE
      ) {
        console.log(
          "Starting automatic LinkedIn scheduling..."
        );

        const linkedinPublisher =
          new LinkedInPublisherService();

        await linkedinPublisher
          .scheduleWeeklyPosts();

        console.log(
          "Automatic LinkedIn scheduling completed."
        );
      }
      else {
        console.log(
          "LinkedIn auto scheduling is disabled."
        );
      }

      console.log(
        "Weekly automation completed."
      );

      return;
    }
    catch (
      error
    ) {
      lastError =
        error;

      const message =
        getErrorMessage(
          error
        );

      const lower =
        message
          .toLowerCase();

      console.error(
        `Attempt ${attempt} failed`
      );

      console.error(
        message
      );

      const imageLimit =
        lower.includes(
          "image generation limit"
        ) ||
        lower.includes(
          "free plan limit"
        ) ||
        lower.includes(
          "image generations requests"
        ) ||
        lower.includes(
          "create more images when the limit resets"
        );

      const uploadLimit =
        lower.includes(
          "upload limit"
        ) ||
        lower.includes(
          "max 0 uploads"
        ) ||
        lower.includes(
          "unable to upload"
        );

      const configError =
        lower.includes(
          "account_limits total"
        ) ||
        lower.includes(
          "posts_per_week"
        ) ||
        lower.includes(
          "no account found for post"
        ) ||
        lower.includes(
          "add more account capacity"
        ) ||
        lower.includes(
          "invalid chatgpt account"
        ) ||
        lower.includes(
          "account_limits cannot be empty"
        ) ||
        lower.includes(
          "account_limits cannot contain negative"
        ) ||
        lower.includes(
          "invalid account limit"
        );

      const linkedinLoginError =
        lower.includes(
          "linkedin login not detected"
        ) ||
        lower.includes(
          "waiting for user to login to linkedin"
        ) ||
        lower.includes(
          "linkedin profile"
        );

      const linkedinScheduleError =
        lower.includes(
          "linkedin"
        ) ||
        lower.includes(
          "schedule button"
        ) ||
        lower.includes(
          "schedule dialog"
        ) ||
        lower.includes(
          "schedule next button"
        ) ||
        lower.includes(
          "post editor not found"
        ) ||
        lower.includes(
          "image upload input not found"
        ) ||
        lower.includes(
          "save this post as a draft"
        ) ||
        lower.includes(
          "draft"
        ) ||
        lower.includes(
          "at least 10 minutes from now"
        );

      const hardLimit =
        imageLimit ||
        uploadLimit;

      if (
        configError
      ) {
        await emailService
          .sendError(
            "LinkedIn Automation Config Error",
            `
LinkedIn automation stopped because the configuration is invalid.

Reason:
Your POSTS_PER_WEEK and ACCOUNT_LIMITS settings do not match correctly.

Examples:

Valid:
POSTS_PER_WEEK = 7
ACCOUNT_LIMITS = [5, 2]

Valid:
POSTS_PER_WEEK = 10
ACCOUNT_LIMITS = [5, 0, 5]

Invalid:
POSTS_PER_WEEK = 25
ACCOUNT_LIMITS = [5, 5]

Because total account capacity is only 10, but posts required are 25.

Date:
${new Date().toString()}

Error:
${message}
`
          );

        emailAlreadySent =
          true;

        return;
      }

      if (
        hardLimit
      ) {
        let reason =
          "Limit reached";

        if (
          imageLimit
        ) {
          reason =
            "ChatGPT image generation limit reached";
        }
        else if (
          uploadLimit
        ) {
          reason =
            "ChatGPT upload limit reached";
        }

        await emailService
          .sendError(
            "LinkedIn Automation Stopped",
            `
LinkedIn automation stopped.

Reason:
${reason}

Completed posts are already saved in posts.json.
When the limit resets, run the bot again.
It will skip completed posts and continue from the remaining post.

Date:
${new Date().toString()}

Error:
${message}
`
          );

        emailAlreadySent =
          true;

        return;
      }

      if (
        linkedinLoginError
      ) {
        await emailService
          .sendError(
            "LinkedIn Login Required",
            `
LinkedIn automation stopped because LinkedIn login was not detected.

Completed ChatGPT posts and images are already saved in posts.json.
After logging in to LinkedIn, run the automation again.
It will skip completed ChatGPT posts and continue LinkedIn scheduling from the remaining posts.

Recommended command:
npm run login-linkedin

Then run:
npm run dev

Date:
${new Date().toString()}

Error:
${message}
`
          );

        emailAlreadySent =
          true;

        return;
      }

      if (
        linkedinScheduleError &&
        attempt === 3
      ) {
        await emailService
          .sendError(
            "LinkedIn Scheduling Failed",
            `
LinkedIn automation failed while scheduling posts.

Important:
The bot should only mark posts as linkedin-scheduled after LinkedIn confirms the final schedule action.
Any failed post should remain scheduled in posts.json so the next run can retry it.

When you run the automation again, it will skip already confirmed LinkedIn scheduled posts and retry the remaining scheduled posts.

Date:
${new Date().toString()}

Error:
${message}
`
          );

        emailAlreadySent =
          true;

        return;
      }

      if (
        attempt < 3
      ) {
        console.log(
          `Retrying attempt ${attempt + 1}/3 after 30 seconds...`
        );

        await wait(
          30000
        );

        continue;
      }
    }
  }

  console.log(
    "All retries failed."
  );

  if (
    !emailAlreadySent
  ) {
    try {
      await emailService
        .sendError(
          "LinkedIn Automation Failed",
          `
Automation failed after 3 attempts.

Completed posts are already saved in posts.json.
When you run the bot again, it will continue from the remaining post.

Date:
${new Date().toString()}

Last Error:
${getErrorMessage(lastError)}
`
        );
    }
    catch (
      emailError
    ) {
      console.error(
        "Failed to send failure email."
      );

      console.error(
        emailError
      );
    }
  }
}

main();