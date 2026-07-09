import "dotenv/config";

import { LinkedInPublisherService }
  from "./linkedin-publisher.service";

async function main() {
  console.log(
    "Checking weekly LinkedIn posts for scheduling..."
  );

  const publisher =
    new LinkedInPublisherService();

  await publisher
    .scheduleWeeklyPosts();
}

main();