import dotenv from "dotenv";
import { ses } from "./awsService.js";
dotenv.config();

export async function sendEmailSES(to, subject, bodyText) {
  const params = {
    Source: process.env.SES_EMAIL_FROM,
    Destination: { ToAddresses: [to] },
    Message: {
      Subject: { Data: subject },
      Body: { Text: { Data: bodyText } },
    },
  };

  return ses.sendEmail(params).promise();
}
