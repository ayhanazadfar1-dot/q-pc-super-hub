export default async function handler(req, res) {
  // فقط درخواست POST پذیرفته می‌شود
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  // دریافت پیام
  const { message, language } = req.body || {};

  if (
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 2000
  ) {
    return res.status(400).json({
      error: "پیام نامعتبر است."
    });
  }

  // کلید فقط از تنظیمات محرمانه Vercel خوانده می‌شود
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  if (!apiKey) {
    return res.status(500).json({
      error: "OPENAI_API_KEY تنظیم نشده است."
    });
  }

  try {
    const response = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content:
                "You are Q PC AI, a helpful and friendly assistant. Answer clearly and accurately. Reply in Persian unless the user writes in another language."
            },
            {
              role: "user",
              content: message.trim()
            }
          ],
          max_tokens: 800
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenAI API error:", data);
      return res.status(502).json({
        error: "خطا در دریافت پاسخ از سرویس هوش مصنوعی."
      });
    }

    const reply = data.choices?.[0]?.message?.content;

    if (!reply) {
      return res.status(502).json({
        error: "پاسخی دریافت نشد."
      });
    }

    return res.status(200).json({ reply });

  } catch (error) {
    console.error("Q PC AI error:", error);

    return res.status(500).json({
      error: "خطای داخلی سرور."
    });
  }
}
