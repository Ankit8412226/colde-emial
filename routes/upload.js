import express from "express";
import fs from "fs";
import multer from "multer";
import pLimit from "p-limit";
import { generateColdEmail } from "../services/aiService.js";
import { uploadToS3Buffer } from "../services/awsService.js";
import { sendEmailSES } from "../services/emailService.js";
import logger from "../utils/logger.js";
import { parseExcel } from "../utils/parseExcel.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

const MAX_PARALLEL = parseInt(process.env.MAX_PARALLEL_EMAILS || "3");

router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded. Please select an Excel file." });
    }

    const rows = parseExcel(req.file.path);
    const limit = pLimit(MAX_PARALLEL);
    const results = [];

    await Promise.all(rows.map(row => limit(async () => {
      const { name, email, subject } = row;
      if (!email || !name || !subject) {
        logger.warn(`Skipping row with missing data: ${JSON.stringify(row)}`);
        return;
      }

      try {
        const content = await generateColdEmail({ name, subject });

        // Upload to S3
        const s3Location = await uploadToS3Buffer(Buffer.from(content), `emails/${email}.txt`);
        logger.info(`Email content saved to S3: ${s3Location}`);

        // Send email via SES
        await sendEmailSES(email, subject, content);

        results.push({ email, status: "sent", s3Location });
        logger.info(`✅ Email sent successfully to ${email}`);
      } catch (error) {
        logger.error(`Failed to process email for ${email}: ${error.message}`);
        results.push({ email, status: "failed", error: error.message });
      }
    })));

    fs.unlinkSync(req.file.path);
    res.json({ success: true, results });
  } catch (error) {
    logger.error(error.message);
    res.status(500).json({ error: error.message });
  }
});

export default router;
