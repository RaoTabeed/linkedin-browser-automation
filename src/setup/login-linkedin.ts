import "dotenv/config";

import { LinkedInService }
  from "../linkedin/linkedin.service";

async function loginLinkedIn() {
  console.log(
    "Starting LinkedIn login setup..."
  );

  const linkedin =
    new LinkedInService();

  try {
    await linkedin.start();

    console.log(
      "LinkedIn login detected."
    );

    console.log(
      "LinkedIn profile is ready."
    );
  }
  catch (
    error
  ) {
    console.error(
      "LinkedIn login setup failed."
    );

    console.error(
      error
    );

    throw error;
  }
  finally {
    await linkedin
      .close()
      .catch(
        () => { }
      );
  }
}

loginLinkedIn();