// Kiểm tra offline: khi DNS máy tra tên Atlas lỗi thì hỏi lại DNS công cộng; tên miền khác giữ nguyên lỗi
const assert = require("node:assert/strict");
const dns = require("node:dns");
const original = dns.lookup, originalResolve = dns.promises.resolve;
dns.lookup = (host, opts, cb) => { const e = new Error(`getaddrinfo EAI_AGAIN ${host}`); e.code = "EAI_AGAIN"; cb(e); };
dns.promises.resolve = async (host) => { const e = new Error(`queryTxt ECONNREFUSED ${host}`); e.code = "ECONNREFUSED"; throw e; };
delete dns.__atlasFallbackInstalled;
const logs = [];
const fakeResolver = { setServers() {}, resolve4: (host, cb) => cb(null, ["10.1.2.3"]) };
const fakePromise = { setServers() {}, resolve: async (host, type) => (type === "SRV" ? [{ name: "ac-x-shard-00-00.abc.mongodb.net", port: 27017 }] : [["authSource=admin"]]) };
const { install, isAtlasHost } = require("../config/dnsFallback");
delete dns.__atlasFallbackInstalled;
install({ resolver: fakeResolver, promiseResolver: fakePromise, log: (m) => logs.push(m) });
(async () => {
  assert.equal(isAtlasHost("ac-lzjtwtf-shard-00-01.hxtdypx.mongodb.net"), true);
  assert.equal(isAtlasHost("api.cloudinary.com"), false);
  await new Promise((done) => dns.lookup("ac-lzjtwtf-shard-00-01.hxtdypx.mongodb.net", {}, (e, a, f) => { assert.equal(e, null); assert.equal(a, "10.1.2.3"); assert.equal(f, 4); done(); }));
  await new Promise((done) => dns.lookup("ac-x.mongodb.net", { all: true }, (e, list) => { assert.deepEqual(list, [{ address: "10.1.2.3", family: 4 }]); done(); }));
  await new Promise((done) => dns.lookup("example.com", {}, (e) => { assert.equal(e.code, "EAI_AGAIN", "tên miền khác không bị đổi"); done(); }));
  const srv = await dns.promises.resolve("_mongodb._tcp.cluster0.hxtdypx.mongodb.net", "SRV");
  assert.equal(srv[0].port, 27017);
  await assert.rejects(dns.promises.resolve("example.com", "TXT"), /ECONNREFUSED/);
  assert.equal(logs.length, 1, "chỉ báo một lần");
  console.log("PASS dự phòng DNS cho MongoDB Atlas: tra IP, SRV qua DNS công cộng khi DNS máy lỗi, không ảnh hưởng tên miền khác");
  dns.lookup = original; dns.promises.resolve = originalResolve;
})().catch((error) => { console.error(error); process.exitCode = 1; });
