import { FileService }
  from "../storage/file.service";

import { LinkedInService }
  from "./linkedin.service";

import {
  LINKEDIN_DRY_RUN
} from "../config/constants";

type LinkedInPost = {
  topic?: string;
  content?: string;
  imagePath?: string;
  scheduledAt?: number;
  scheduledDate?: string;
  status?: string;
  linkedinStatus?: string;
  linkedinScheduledAt?: number;
  linkedinScheduledDate?: string;
  linkedinScheduledOn?: number;
  lastDryRunAt?: number;
  linkedinError?: string;

  [key: string]: any;
};

type PostItem = {
  post: LinkedInPost;
  index: number;
};

export class LinkedInPublisherService {
  private fileService =
    new FileService();

  private hasPostContent(
    post: LinkedInPost
  ) {
    return Boolean(
      post &&
      post.content &&
      post.imagePath &&
      post.scheduledAt
    );
  }

  private isAlreadyLinkedInScheduled(
    post: LinkedInPost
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

  private isAvailableToSchedule(
    post: LinkedInPost
  ) {
    if (
      !this.hasPostContent(
        post
      )
    ) {
      return false;
    }

    if (
      this.isAlreadyLinkedInScheduled(
        post
      )
    ) {
      return false;
    }

    if (
      post.status !==
      "scheduled"
    ) {
      return false;
    }

    return true;
  }

  private getAvailablePosts(
    posts: LinkedInPost[]
  ) {
    return posts
      .map(
        (
          post: LinkedInPost,
          index: number
        ): PostItem => ({
          post:
            post,

          index:
            index
        })
      )
      .filter(
        (
          item: PostItem
        ) =>
          this.isAvailableToSchedule(
            item.post
          )
      );
  }

  private hasAnyReadyPost(
    posts: LinkedInPost[]
  ) {
    return posts
      .some(
        (
          post: LinkedInPost
        ) =>
          this.hasPostContent(
            post
          )
      );
  }

  private getDisplayDate(
    timestamp: number
  ) {
    return new Date(
      timestamp
    ).toLocaleString(
      "en-US",
      {
        weekday:
          "long",

        year:
          "numeric",

        month:
          "long",

        day:
          "numeric",

        hour:
          "numeric",

        minute:
          "2-digit"
      }
    );
  }

  private makeSafeFutureTime(
    offset: number
  ) {
    const date =
      new Date();

    date.setHours(
      date.getHours() + 2 + offset,
      0,
      0,
      0
    );

    return date.getTime();
  }

  private repairPastScheduleTime(
    item: PostItem,
    offset: number
  ) {
    const minimum =
      Date.now() +
      10 * 60 * 1000;

    if (
      item.post.scheduledAt &&
      item.post.scheduledAt >
        minimum
    ) {
      return;
    }

    const newTime =
      this.makeSafeFutureTime(
        offset
      );

    item.post.scheduledAt =
      newTime;

    item.post.scheduledDate =
      this.getDisplayDate(
        newTime
      );

    console.log(
      `Post ${item.index + 1} schedule time was in the past. Updated to ${item.post.scheduledDate}.`
    );
  }

  async scheduleWeeklyPosts() {
    const posts:
      LinkedInPost[] =
      await this.fileService
        .loadPosts();

    const availablePosts =
      this.getAvailablePosts(
        posts
      );

    if (
      availablePosts.length === 0
    ) {
      if (
        this.hasAnyReadyPost(
          posts
        )
      ) {
        console.log(
          "No unscheduled LinkedIn posts found. They may already be scheduled."
        );

        return;
      }

      throw new Error(
        "No available LinkedIn posts found to schedule."
      );
    }

    console.log(
      `${availablePosts.length} LinkedIn post(s) available for scheduling.`
    );

    const linkedin =
      new LinkedInService();

    try {
      await linkedin
        .start();

      let offset =
        0;

      for (
        const item of availablePosts
      ) {
        const postNo =
          item.index + 1;

        this.repairPastScheduleTime(
          item,
          offset
        );

        posts[
          item.index
        ] =
          item.post;

        await this.fileService
          .savePosts(
            posts
          );

        console.log(
          `Scheduling LinkedIn post ${postNo}...`
        );

        try {
          await linkedin
            .schedulePost(
              item.post.content!,
              item.post.imagePath!,
              item.post.scheduledAt!,
              LINKEDIN_DRY_RUN
            );

          if (
            LINKEDIN_DRY_RUN
          ) {
            item.post.lastDryRunAt =
              Date.now();

            item.post.linkedinStatus =
              "dry-run";

            item.post.linkedinError =
              "";

            posts[
              item.index
            ] =
              item.post;

            await this.fileService
              .savePosts(
                posts
              );

            console.log(
              `Post ${postNo} dry-run completed. Status kept as scheduled.`
            );

            console.log(
              "Dry run schedules only one post for safety."
            );

            return;
          }

          item.post.status =
            "linkedin-scheduled";

          item.post.linkedinStatus =
            "scheduled";

          item.post.linkedinScheduledAt =
            item.post.scheduledAt;

          item.post.linkedinScheduledDate =
            item.post.scheduledDate;

          item.post.linkedinScheduledOn =
            Date.now();

          item.post.linkedinError =
            "";

          posts[
            item.index
          ] =
            item.post;

          await this.fileService
            .savePosts(
              posts
            );

          console.log(
            `Post ${postNo} marked as linkedin-scheduled.`
          );
        }
        catch (
          error
        ) {
          item.post.status =
            "scheduled";

          item.post.linkedinStatus =
            "failed";

          item.post.linkedinError =
            String(
              error
            );

          item.post.linkedinFailedAt =
            Date.now();

          posts[
            item.index
          ] =
            item.post;

          await this.fileService
            .savePosts(
              posts
            );

          console.error(
            `Post ${postNo} LinkedIn scheduling failed.`
          );

          console.error(
            error
          );

          throw error;
        }

        offset++;
      }
    }
    finally {
      await linkedin
        .close()
        .catch(
          () => { }
        );
    }

    console.log(
      "LinkedIn weekly scheduling completed."
    );
  }
}