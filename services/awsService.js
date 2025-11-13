import AWS from "aws-sdk";
import dotenv from "dotenv";
import logger from "../utils/logger.js";

dotenv.config();

const region = process.env.AWS_REGION || "eu-north-1";

// Validate AWS credentials
if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
  logger.warn("⚠️  AWS credentials not fully configured. S3 and SES operations may fail.");
}

AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region
});

export const s3 = new AWS.S3();
export const ses = new AWS.SES({ region });

/**
 * Upload a buffer to S3
 * @param {Buffer} buffer - The file buffer to upload
 * @param {string} key - S3 object key (path)
 * @param {string} contentType - MIME type (default: text/plain)
 * @returns {Promise<string>} S3 object URL
 */
export async function uploadToS3Buffer(buffer, key, contentType = "text/plain") {
  try {
    if (!process.env.S3_BUCKET) {
      throw new Error("S3_BUCKET environment variable is not set");
    }

    if (!buffer || buffer.length === 0) {
      throw new Error("Cannot upload empty buffer to S3");
    }

    const params = {
      Bucket: process.env.S3_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType
    };

    logger.info(`Uploading to S3: s3://${params.Bucket}/${params.Key}`);

    const res = await s3.upload(params).promise();

    logger.info(`✅ Successfully uploaded to S3: ${res.Location}`);
    return res.Location; // public URL if bucket allows
  } catch (error) {
    logger.error(`❌ S3 upload failed for key "${key}": ${error.message}`);

    // Provide more helpful error messages
    if (error.code === "NoSuchBucket") {
      throw new Error(`S3 bucket "${process.env.S3_BUCKET}" does not exist. Please check your S3_BUCKET environment variable.`);
    } else if (error.code === "AccessDenied") {
      throw new Error(`Access denied to S3 bucket. Please check your AWS credentials and bucket permissions.`);
    } else if (error.code === "InvalidAccessKeyId" || error.code === "SignatureDoesNotMatch") {
      throw new Error(`Invalid AWS credentials. Please check your AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.`);
    }

    throw error;
  }
}
