/**
 * Dự phòng DNS cho MongoDB Atlas
 *
 * Một số mạng (wifi trường, nhà mạng, điện thoại phát wifi) tra tên *.mongodb.net lỗi:
 * querySrv ECONNREFUSED / ETIMEOUT, getaddrinfo EAI_AGAIN / ENOTFOUND.
 * File này chỉ can thiệp khi DNS của máy tra tên Atlas THẤT BẠI: khi đó hỏi lại DNS công cộng 8.8.8.8, 1.1.1.1.
 * Mạng bình thường thì không thay đổi gì. Các tên miền khác không bị ảnh hưởng
 */
const dns = require("node:dns");

const PUBLIC_DNS = ["8.8.8.8", "1.1.1.1", "8.8.4.4"];
const RETRY_CODES = new Set(["EAI_AGAIN", "ENOTFOUND", "ESERVFAIL", "ETIMEOUT", "ECONNREFUSED", "EREFUSED", "ENODATA", "ENOTIMP"]);
const isAtlasHost = (name = "") => /(^|\.)mongodb\.net\.?$/i.test(String(name));

function install({ resolver = new dns.Resolver({ timeout: 4000, tries: 2 }), promiseResolver = new dns.promises.Resolver({ timeout: 4000, tries: 2 }), log = console.warn } = {}) {
  if (dns.__atlasFallbackInstalled) return;
  resolver.setServers(PUBLIC_DNS);
  promiseResolver.setServers(PUBLIC_DNS);
  let warned = false;
  const note = () => { if (!warned) { warned = true; log("DNS mạng hiện tại không tra được MongoDB Atlas, đang dùng DNS công cộng 8.8.8.8, 1.1.1.1"); } };

  // 1. Tra địa chỉ IP của từng máy chủ (net.connect, tls.connect dùng dns.lookup)
  const originalLookup = dns.lookup;
  dns.lookup = function lookupWithFallback(hostname, options, callback) {
    if (typeof options === "function") { callback = options; options = {}; }
    const opts = typeof options === "number" ? { family: options } : (options || {});
    return originalLookup.call(dns, hostname, opts, (error, address, family) => {
      if (!error || !isAtlasHost(hostname) || !RETRY_CODES.has(error.code)) return callback(error, address, family);
      resolver.resolve4(hostname, (fallbackError, addresses) => {
        if (fallbackError || !addresses?.length) return callback(error);
        note();
        if (opts.all) return callback(null, addresses.map((item) => ({ address: item, family: 4 })));
        return callback(null, addresses[0], 4);
      });
    });
  };

  // 2. Tra bản ghi SRV, TXT của chuỗi mongodb+srv:// (driver dùng dns.promises.resolve)
  const originalResolve = dns.promises.resolve;
  dns.promises.resolve = async function resolveWithFallback(hostname, rrtype, ...rest) {
    try {
      return await originalResolve.call(dns.promises, hostname, rrtype, ...rest);
    } catch (error) {
      if (!isAtlasHost(hostname) || !RETRY_CODES.has(error.code)) throw error;
      const result = await promiseResolver.resolve(hostname, rrtype).catch(() => { throw error; });
      note();
      return result;
    }
  };
  dns.__atlasFallbackInstalled = true;
}

install();
module.exports = { install, isAtlasHost };
