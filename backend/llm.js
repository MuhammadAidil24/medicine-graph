const { LLM_BASE_URL, LLM_API_KEY, LLM_MODEL } = process.env;

// Kirim satu pesan ke LLM (format OpenAI, didukung juga oleh Gemini), kembalikan teks jawabannya
export async function tanyaLLM(instruksi, isi) {
  if (!LLM_BASE_URL || !LLM_API_KEY || !LLM_MODEL)
    throw new Error(
      "LLM_BASE_URL, LLM_API_KEY, atau LLM_MODEL di .env masih kosong.",
    );

  const res = await fetch(
    `${LLM_BASE_URL.replace(/\/$/, "")}/chat/completions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        temperature: 0, // 0 = sekonsisten mungkin
        messages: [
          { role: "system", content: instruksi },
          { role: "user", content: isi },
        ],
      }),
      signal: AbortSignal.timeout(60000),
    },
  );
  if (!res.ok)
    throw new Error(
      `LLM menolak permintaan (${res.status}): ${await res.text()}`,
    );
  return (await res.json()).choices[0].message.content ?? "";
}
