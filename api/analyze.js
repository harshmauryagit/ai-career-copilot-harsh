
const SYSTEM_PROMPT = `You are an expert career coach and ATS specialist.

Analyze the resume against the job description.

Return ONLY valid JSON with these exact fields:
{
  "ats_score": 0,
  "summary": "Overall assessment",
  "strengths": ["Strength 1", "Strength 2"],
  "missing_keywords": ["Keyword 1", "Keyword 2"],
  "improvements": ["Improvement 1", "Improvement 2"]
}

Rules:
- Give a realistic score between 0 and 100.
- Never invent candidate skills or experience.
- Identify keywords actually missing from the resume.
- Give actionable advice for fresh graduates.
- Keep feedback specific and concise.
- Return no text outside JSON.`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { resume, jobDesc } = req.body || {};

    if (!resume || !jobDesc) {
      return res.status(400).json({
        error: "Resume and job description are required."
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API key is not configured."
      });
    }

    const response = await fetch("/api/analyze", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        resume: resumeText,
        jobDesc: jobDesc
    })
});

const result = await response.json();

if (!response.ok) {
    throw new Error(result.error || "Analysis failed");
}

displayResults(result);

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data);
      return res.status(response.status).json({
        error: data.error?.message || "Gemini API request failed."
      });
    }

    const aiResponse =
      data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!aiResponse) {
      throw new Error("Empty response from Gemini.");
    }

    const match = aiResponse.match(/\{[\s\S]*\}/);

    if (!match) {
      throw new Error("Invalid JSON returned by AI.");
    }

    const analysis = JSON.parse(match[0]);

    return res.status(200).json(analysis);

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: error.message || "Internal server error."
    });
  }
}
