import axios from "axios";
import { OPENROUTER_API_KEY } from "./env.js";

export const getSummary = async (extractedText, filename) => {
  try {
    // Validate input
    if (!extractedText || extractedText.trim().length === 0) {
      throw new Error("No text provided for summarization");
    }

    // Truncate text if too long (adjust based on model's context window)
    // Adjust based on your needs
    const textToSummarize = extractedText;

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "mistralai/devstral-2512:free",
        messages: [
          {
            role: "system",
            content: `You are an expert document analyzer and summarizer. Your task is to provide clear, concise, and comprehensive summaries of documents. Focus on extracting key points, main arguments, important details, and actionable insights.`,
          },
          {
            role: "user",
            content: `Please analyze and summarize the following document titled "${filename}".

Provide a structured summary with the following sections:

1. **Overview** (2-3 sentences): What is this document about?

2. **Key Points** (bullet points): List the 5-7 most important points or findings.

3. **Main Arguments/Themes**: What are the central ideas or arguments presented?

4. **Important Details**: Any critical data, statistics, dates, or names mentioned.

5. **Conclusions/Recommendations**: What conclusions does the document reach? Any recommendations or action items?

6. **Relevance**: Who would benefit from reading this document and why?

Document text:
---
${textToSummarize}
---

Please provide a clear, well-structured summary.`,
          },
        ],
        temperature: 0.3, // Lower temperature for more focused summaries
        max_tokens: 1500, // Adjust based on desired summary length
      },
      {
        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`, // Use environment variable
          "Content-Type": "application/json",
        },
        timeout: 60000, // 60 second timeout
      }
    );

    // Extract the summary from the response
    const summary = response.data.choices[0].message.content;

    return {
      success: true,
      summary: summary,
      model: response.data.model,
      tokensUsed: response.data.usage,
    };
  } catch (error) {
    console.error(
      "Error generating summary:",
      error.response?.data || error.message
    );

    return {
      success: false,
      error: error.response?.data?.error?.message || error.message,
      summary: null,
    };
  }
};
