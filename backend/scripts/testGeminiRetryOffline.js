// Kiểm tra offline: Gemini quá tải thì thử lại, sai mô hình thì báo đúng lỗi, lỗi mạng báo riêng
const assert = require("node:assert/strict");
process.env.GEMINI_API_KEY = "test"; process.env.GEMINI_MODEL = "gemini-test"; delete process.env.GEMINI_FALLBACK_MODEL;
const { analyzeWithGeminiVision } = require("../services/skinAnalysis/providers/geminiVisionProvider");
const ok = { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "{\"skinType\":\"oily\"}" }] } }] }) };
const fail = (status, message) => ({ ok: false, status, text: async () => JSON.stringify({ error: { message } }) });
const image = { buffer: Buffer.from("x"), mimeType: "image/jpeg" };
const originalWarn = console.warn; console.warn = () => {};
(async () => {
  let calls = 0;
  global.fetch = async () => (++calls < 3 ? fail(503, "The model is overloaded") : ok);
  assert.deepEqual(await analyzeWithGeminiVision(image), { skinType: "oily" }); assert.equal(calls, 3, "thử lại 2 lần khi 503");
  calls = 0; global.fetch = async () => { calls++; return fail(404, "models/gemini-test is not found"); };
  await assert.rejects(analyzeWithGeminiVision(image), (e) => e.code === "SKIN_ANALYSIS_MODEL_NOT_FOUND" && /404/.test(e.detail)); assert.equal(calls, 1, "404 không thử lại");
  calls = 0; global.fetch = async () => { calls++; throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } }); };
  await assert.rejects(analyzeWithGeminiVision(image), (e) => e.code === "SKIN_ANALYSIS_NETWORK" && e.detail === "ENOTFOUND");
  calls = 0; global.fetch = async () => { calls++; return fail(429, "Resource has been exhausted"); };
  await assert.rejects(analyzeWithGeminiVision(image), (e) => e.code === "SKIN_ANALYSIS_RATE_LIMITED"); assert.equal(calls, 2, "429 thử lại 1 lần");
  process.env.GEMINI_FALLBACK_MODEL = "gemini-backup"; const used = [];
  global.fetch = async (url) => { used.push(url.includes("gemini-backup") ? "backup" : "main"); return url.includes("gemini-backup") ? ok : fail(503, "overloaded"); };
  assert.deepEqual(await analyzeWithGeminiVision(image), { skinType: "oily" }); assert.equal(used.at(-1), "backup", "chuyển sang mô hình dự phòng");
  console.warn = originalWarn;
  console.log("PASS Gemini: thử lại khi quá tải, mô hình dự phòng, báo đúng lỗi sai mô hình, hết lượt, lỗi mạng");
})().catch((e) => { console.warn = originalWarn; console.error(e); process.exitCode = 1; });
