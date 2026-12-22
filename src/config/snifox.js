const AppError = require('../utils/AppError');

/**
 * Penghubung ke SnifoxAI Gateway.
 *
 * SnifoxAI kompatibel dengan API OpenAI, jadi cukup memakai fetch bawaan Node:
 *   POST {SNIFOXAI_BASE_URL}/chat/completions
 *   Authorization: Bearer {SNIFOXAI_API_KEY}
 *
 * API key hanya dibaca dari environment variable di server. Key tidak pernah
 * dikirim ke browser dan tidak pernah ditulis di kode.
 */

const DEFAULT_BASE_URL = 'https://core.snifoxai.com/v1';
const DEFAULT_TIMEOUT_MS = 8000;

function getConfig() {
  const apiKey = process.env.SNIFOXAI_API_KEY;
  const model = process.env.SNIFOXAI_MODEL;

  if (!apiKey) {
    throw new AppError(
      'SIPUS Bot belum siap. Kunci layanan (SNIFOXAI_API_KEY) belum diatur di server.',
      503
    );
  }

  if (!model) {
    throw new AppError(
      'SIPUS Bot belum siap. Nama model (SNIFOXAI_MODEL) belum diatur di server.',
      503
    );
  }

  return {
    apiKey,
    model,
    baseUrl: (process.env.SNIFOXAI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, ''),
    timeoutMs: Number(process.env.SNIFOXAI_TIMEOUT_MS) || DEFAULT_TIMEOUT_MS,
  };
}

/** Ambil teks jawaban dari bentuk response OpenAI-compatible. */
function readReply(payload) {
  const content = payload && payload.choices && payload.choices[0]
    && payload.choices[0].message && payload.choices[0].message.content;

  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part && part.text))
      .filter(Boolean)
      .join(' ')
      .trim();
  }
  return '';
}

/**
 * Kirim percakapan ke SnifoxAI dan kembalikan jawaban teks.
 * Semua kegagalan diterjemahkan menjadi AppError dengan pesan bahasa Indonesia.
 */
async function createChatCompletion(messages) {
  const { apiKey, model, baseUrl, timeoutMs } = getConfig();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        max_tokens: 400,
      }),
      signal: controller.signal,
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch (_) {
      payload = null;
    }

    if (!response.ok) {
      const detail = payload && payload.error
        ? payload.error.message || payload.error
        : 'tanpa keterangan';
      console.error('[snifox] gagal', response.status, detail);

      if (response.status === 401 || response.status === 403) {
        throw new AppError('Kunci layanan SIPUS Bot tidak valid. Hubungi admin sekolah.', 502);
      }
      if (response.status === 429) {
        throw new AppError('SIPUS Bot sedang ramai. Coba lagi beberapa saat lagi.', 503);
      }
      throw new AppError('SIPUS Bot sedang tidak dapat menjawab. Coba lagi nanti.', 502);
    }

    const reply = readReply(payload);
    if (!reply) {
      console.error('[snifox] jawaban kosong', JSON.stringify(payload).slice(0, 300));
      throw new AppError('SIPUS Bot tidak mengirim jawaban. Coba lagi.', 502);
    }

    return {
      reply,
      model: (payload && payload.model) || model,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;

    if (error.name === 'AbortError') {
      throw new AppError('SIPUS Bot terlalu lama menjawab. Coba lagi dengan pertanyaan yang lebih singkat.', 504);
    }

    console.error('[snifox] koneksi gagal', error.message);
    throw new AppError('SIPUS Bot sedang tidak dapat dihubungi. Coba lagi nanti.', 502);
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { createChatCompletion, getConfig, readReply };
