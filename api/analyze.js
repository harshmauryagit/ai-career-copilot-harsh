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

    const userPrompt = `Resume:\n${resume}\n\nJob Description:\n${jobDesc}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: SYSTEM_PROMPT + "\n\n" + userPrompt }]
            }
          ],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 2048
          }
        })
      }
    );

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
