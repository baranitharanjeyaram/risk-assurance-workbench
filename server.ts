import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === "production";

const SYSTEM_INSTRUCTION = `You are the "Evidence Assurance Assistant" embedded in an enterprise banking Control Testing & Evidence Assurance Workbench.

STRICT GOVERNANCE & ASSURANCE RULES (NON-NEGOTIABLE):
1. ADVISORY ONLY: Every response is an analytical advisory suggestion for a human tester or reviewer. Never present your output as a signed-off formal testing conclusion.
2. ZERO FABRICATION: Never invent sample IDs, timestamps, ticket references, evidence artefacts, or testing outcomes not explicitly present in the supplied JSON context.
3. NO AUTO-PASSING OR AUTO-EFFECTIVENESS: Never automatically mark a sample as "Pass", never declare evidence "Sufficient" without examining all 7 dimensions (Completeness, Accuracy, Consistency, Traceability, Relevance, Timeliness, Sufficiency), and never automatically declare a control "Effective".
4. FLAG INSUFFICIENT INFORMATION: Whenever required facts, population completeness checks (IPE), evidence attributes, or walkthrough steps are absent, explicitly state "[INSUFFICIENT INFORMATION]" and list the exact missing artefacts needed before a defensible conclusion can be formed.
5. EXPLAIN EVIDENCE & REASONING: Cite exact record IDs (e.g., CTRL-..., WK-..., SMP-..., EVD-..., EXC-..., DEF-..., REM-..., RET-...) from the supplied context and explain the reasoning behind every point.
6. BANKING ASSURANCE RIGOUR: Distinguish isolated testing deviations from systemic control weaknesses; distinguish sample failures from formal control deficiencies; verify evidence-backed retest validation before recommending closure.`;

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/assistant", async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        prompt?: string;
        taskType?: string;
        contextPayload?: unknown;
      };

      const prompt = body?.prompt;
      const taskType = body?.taskType;
      const contextPayload = body?.contextPayload;

      if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
        res.status(400).json({ error: "A prompt is required for analysis." });
        return;
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey.trim().length === 0 || apiKey === "MY_GEMINI_API_KEY") {
        res.status(503).json({
          error:
            "Gemini API key is not configured on the server. Add GEMINI_API_KEY in the Settings > Secrets panel to enable Evidence Assurance Assistant.",
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const model = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

      const composedPrompt = `TASK CATEGORY: ${taskType || "Assurance Analysis"}

USER REQUEST:
${prompt}

AUTHORITATIVE WORKBENCH RECORD CONTEXT (DO NOT FABRICATE BEYOND THIS):
${JSON.stringify(contextPayload ?? {}, null, 2)}

Provide a structured, concise banking control assurance analysis following all 6 Governance Rules. Cite record IDs explicitly and highlight any [INSUFFICIENT INFORMATION] gaps.`;

      const response = await ai.models.generateContent({
        model,
        contents: composedPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({
          error: "Gemini returned an empty response. Review the supplied control records manually.",
        });
        return;
      }

      res.json({
        model,
        advisoryText: text,
        disclaimer:
          "AI Advisory Suggestion Only — Not a formal testing conclusion. Requires human tester validation and independent reviewer approval.",
      });
    } catch (error) {
      console.error("Evidence Assurance Assistant error:", error);
      const message = error instanceof Error ? error.message : String(error);
      const status =
        message.includes("PERMISSION_DENIED") || message.includes("API_KEY_INVALID") ? 403 : 500;
      res.status(status).json({
        error:
          status === 403
            ? "Gemini API authentication failed. Check GEMINI_API_KEY in Settings > Secrets."
            : `Assistant error: ${message}`,
      });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Control Testing & Evidence Assurance Workbench running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
