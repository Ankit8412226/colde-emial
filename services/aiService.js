import axios from "axios";
import dotenv from "dotenv";
import logger from "../utils/logger.js";

dotenv.config();

const BASE = process.env.LLM_BASE_URL || "https://api.sambanova.ai/v1";
const KEY = process.env.SAMBANOVA_API_KEY;
const MODEL = process.env.LLM_MODEL || "Llama-4-Maverick-17B-128E-Instruct";

if (!BASE) {
  logger.warn("⚠️  LLM_BASE_URL not set. AI email generation will fail.");
}

if (!KEY) {
  logger.warn("⚠️  SambaNova API key not set (SAMBANOVA_API_KEY). AI email generation will fail.");
}

/**
 * Generate a cold email using SambaNova API
 * @param {Object} params
 * @param {string} params.name - Recipient or company name
 * @param {string} params.subject - Subject line for the email
 * @param {Object} [params.extra] - Optional extra context
 */
export async function generateColdEmail({ name, subject, extra = {} }) {
  if (!BASE) {
    throw new Error("LLM_BASE_URL environment variable is not set.");
  }
  if (!KEY) {
    throw new Error("SAMBANOVA_API_KEY environment variable is not set.");
  }

  // Prompt body
  const prompt = `
You are an email copywriting assistant. Write a short, friendly, and professional cold email for ${name}.
We are an IT services provider. Subject: "${subject}".
Keep it concise (3–6 sentences) with 1 clear CTA to schedule a call or reply.
Tone: professional, helpful. Mention "we help companies with cloud, devops, and product engineering".
Include a plain text sign-off.
Extra context: ${JSON.stringify(extra)}
`.trim();

  const apiUrl = `${BASE}/chat/completions`;

  const body = {
    model: MODEL,
    messages: [
      {
        role: "user",
        content: prompt  // Fixed: removed the array structure, just use string
      }
    ],
    temperature: 0.7,
    max_tokens: 400
  };

  logger.info(`Calling AI service: ${apiUrl}`);

  try {
    const res = await axios.post(apiUrl, body, {
      headers: {
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json"
      },
      timeout: 30000
    });

    // Parse SambaNova API response
    const content = res?.data?.choices?.[0]?.message?.content;

    if (!content) {
      logger.warn("Unexpected API response structure:", JSON.stringify(res.data, null, 2));
      throw new Error("AI service returned an empty or unexpected response");
    }

    logger.info(`✅ AI email generated successfully for ${name}`);
    return content.trim();
  } catch (error) {
    logger.error(`❌ AI service error: ${error.message}`);

    if (error.response) {
      const { status, statusText, data } = error.response;
      if (status === 404) {
        throw new Error(
          `AI service endpoint not found (404). Check your LLM_BASE_URL. Current URL: ${apiUrl}`
        );
      } else if (status === 401 || status === 403) {
        throw new Error(
          `AI service authentication failed (${status}). Check your SAMBANOVA_API_KEY.`
        );
      } else {
        throw new Error(
          `AI service error (${status} ${statusText}): ${JSON.stringify(data)}`
        );
      }
    } else if (error.code === 'ECONNABORTED') {
      throw new Error(
        `AI service request timeout after 30 seconds. Please try again.`
      );
    } else if (error.request) {
      throw new Error(
        `Unable to reach AI service at ${apiUrl}. Please check your LLM_BASE_URL and network connection.`
      );
    } else {
      throw new Error(`AI service request failed: ${error.message}`);
    }
  }
}
