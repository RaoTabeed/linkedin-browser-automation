import nodemailer from "nodemailer";
export class EmailService {
    constructor() {
  if (
    !process.env.EMAIL_USER ||
    !process.env.EMAIL_PASSWORD ||
    !process.env.EMAIL_TO
  ) {
    throw new Error(
      "Email configuration missing in .env"
    );
  }
}
  private transporter =
    nodemailer.createTransport({
      service: "gmail",
      auth: {
        user:
          process.env.EMAIL_USER,
        pass:
          process.env.EMAIL_PASSWORD
      }
    });

  async sendError(
    subject: string,
    message: string
  ) {
    try {
      await this.transporter.sendMail({
        from:
          process.env.EMAIL_USER,

        to:
          process.env.EMAIL_TO,

        subject,

        text:
          message
      });

      console.log(
        "Failure email sent."
      );
    }
    catch (error) {
      console.error(
        "Failed to send email:"
      );

      console.error(error);
    }
  }
}