import { GoogleGenerativeAI } from "@google/generative-ai";
import { AuditIssue } from "@glance/shared";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
const MODELS = ["gemini-1.5-flash-latest", "gemini-1.5-flash", "gemini-pro"];

const COMMON_FALLBACKS: Record<string, any> = {
  "aria-allowed-attr": {
    whyItMatters: "Invalid ARIA attributes can cause screen readers to ignore elements or announce incorrect states.",
    whoIsAffected: "Screen reader users",
    howToFix: "Remove the restricted ARIA attributes or use those permitted for this role."
  },
  "landmark-one-main": {
    whyItMatters: "The <main> landmark allows users to bypass navigation and headers to reach content quickly.",
    whoIsAffected: "Keyboard and screen reader users",
    howToFix: "Wrap your primary page content in a <main> element."
  },
  "page-has-heading-one": {
    whyItMatters: "H1 headings provide the primary context for the page's purpose.",
    whoIsAffected: "Screen reader users, SEO",
    howToFix: "Add a <h1> tag that describes the page content."
  },
  "image-alt": {
    whyItMatters: "Alt text describes visual information for those who cannot see the images.",
    whoIsAffected: "Blind and low-vision users",
    howToFix: "Add a descriptive alt attribute to the <img> tag."
  },
  "region": {
    whyItMatters: "Landmarks (regions) help users navigate the page structure efficiently.",
    whoIsAffected: "Screen reader users",
    howToFix: "Ensure all content is contained within appropriate landmark elements like <header>, <nav>, <main>, and <footer>."
  }
};

export async function enrichIssuesWithAI(issues: AuditIssue[]): Promise<AuditIssue[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "YOUR_API_KEY") {
    return issues.map(i => ({ ...i, aiExplanation: COMMON_FALLBACKS[i.id] }));
  }

  const topIssues = issues.slice(0, 10);
  const remainingIssues = issues.slice(10);

  const prompt = `Analyze these a11y issues. Return JSON: { [id]: { whyItMatters, whoIsAffected, howToFix } }. Issues: ${JSON.stringify(topIssues.map(i => ({ id: i.id, title: i.title }))) }`;

  for (const modelName of MODELS) {
    try {
      const model = genAI.getGenerativeModel({ 
        model: modelName,
        generationConfig: { responseMimeType: "application/json" }
      });
      const result = await model.generateContent(prompt);
      const aiResults = JSON.parse(result.response.text());

      const enrichedTopIssues = topIssues.map(issue => ({
        ...issue,
        aiExplanation: aiResults[issue.id] || COMMON_FALLBACKS[issue.id] || undefined
      }));

      return [...enrichedTopIssues, ...remainingIssues];
    } catch (error: any) {
      console.warn(`Attempt with ${modelName} failed: ${error.message || error}`);
      if (error.status !== 403 && error.status !== 404) break; // Don't retry for non-key related errors
    }
  }

  // Final Fallback: provide local insights for common rules if API fails
  return issues.map(issue => ({
    ...issue,
    aiExplanation: issue.aiExplanation || COMMON_FALLBACKS[issue.id]
  }));
}
