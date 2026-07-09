import "dotenv/config";

import { FileService }
  from "../storage/file.service";

async function main() {
  const fileService =
    new FileService();

  const posts =
    await fileService
      .loadPosts();

  let changed =
    0;

  for (
    const post of posts
  ) {
    if (
      post.content &&
      post.imagePath
    ) {
      post.status =
        "image-generated";

      delete post.scheduledAt;
      delete post.scheduledDate;

      delete post.linkedinStatus;
      delete post.linkedinScheduledAt;
      delete post.linkedinScheduledDate;
      delete post.linkedinScheduledOn;
      delete post.linkedinFailedAt;
      delete post.linkedinError;
      delete post.lastDryRunAt;

      changed++;
    }
  }

  await fileService
    .savePosts(
      posts
    );

  console.log(
    `Reset ${changed} post(s).`
  );
}

main();