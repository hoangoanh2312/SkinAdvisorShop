import { useState } from "react";
import { BadgeCheck, Clock, Compass, Gift, Headphones, Heart, LifeBuoy, Mail, MapPin, MessageCircle, Phone, ScanFace, Send, ShoppingBag, Sparkles, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import axiosClient, { apiErrorMessage } from "../../api/axiosClient";
import { STORE_INFO, mapHref, phoneHref, socialLinks, zaloHref } from "../../config/storeInfo";

function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ busy: false, ok: "", error: "" });
  const submit = async (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setState({ busy: false, ok: "", error: "Vui lòng nhập email hợp lệ" });
    setState({ busy: true, ok: "", error: "" });
    try {
      const { data } = await axiosClient.post("/newsletter/subscribe", { email: email.trim() });
      setState({ busy: false, ok: data.message, error: "" });
      setEmail("");
    } catch (error) {
      setState({ busy: false, ok: "", error: apiErrorMessage(error, "Chưa đăng ký được, vui lòng thử lại sau") });
    }
  };
  return (
    <div className="footer-newsletter-form">
      <form onSubmit={submit} noValidate>
        <Mail className="fx-input-icon" aria-hidden="true" />
        <input type="email" placeholder="Email của bạn" aria-label="Email nhận bản tin" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} />
        <button type="submit" disabled={state.busy}>{state.busy ? "ĐANG GỬI" : "ĐĂNG KÝ"} <Send aria-hidden="true" /></button>
      </form>
      <p className="footer-newsletter-status" role="status" aria-live="polite">{state.ok || state.error}</p>
    </div>
  );
}

export default function Footer() {
  const { hotline, email, address, workingHours } = STORE_INFO;
  const socials = socialLinks();
  return (
    <footer className="footer fx-footer">
      {/* Họa tiết trang trí: vầng sáng và ngôi sao nhỏ lấp lánh (aria-hidden, không ảnh hưởng nội dung) */}
      <span className="fx-glow fx-glow-1" aria-hidden="true" /><span className="fx-glow fx-glow-2" aria-hidden="true" />
      <span className="fx-star fx-star-1" aria-hidden="true">✦</span><span className="fx-star fx-star-2" aria-hidden="true">✦</span><span className="fx-star fx-star-3" aria-hidden="true">✧</span><span className="fx-star fx-star-4" aria-hidden="true">✦</span>
      <div className="container newsletter">
        <div>
          <span className="eyebrow light fx-eyebrow"><Sparkles aria-hidden="true" /> BẢN TIN sandwich beauty</span>
          <h2>Hiểu da để chăm sóc đúng hơn</h2>
          <p>Nhận kiến thức chăm da, hoạt chất mới và ưu đãi được chọn riêng</p>
          <ul className="fx-perks" aria-label="Quyền lợi khi đăng ký bản tin">
            <li><Sparkles aria-hidden="true" /> Mẹo chăm da mỗi tuần</li>
            <li><Gift aria-hidden="true" /> Ưu đãi dành riêng</li>
            <li><Heart aria-hidden="true" /> Không gửi thư rác</li>
          </ul>
        </div>
        <NewsletterForm />
      </div>
      <div className="container footer-grid">
        <div>
          <Link to="/" className="logo logo-light sandwich-footer-logo" aria-label="sandwich beauty, về trang chủ"><BrandLogo light /></Link>
          <p>Chăm sóc da bắt đầu từ lựa chọn phù hợp với nhu cầu của bạn</p>
          <ul className="fx-trust">
            <li><Truck aria-hidden="true" /> Miễn phí giao hàng</li>
            <li><BadgeCheck aria-hidden="true" /> Hàng chính hãng</li>
            <li><ScanFace aria-hidden="true" /> Phân tích da bằng AI</li>
          </ul>
          {socials.length > 0 && <div className="social">{socials.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noreferrer" aria-label={`sandwich beauty trên ${label}`}>{label}</a>)}</div>}
        </div>
        <div>
          <h4><ShoppingBag aria-hidden="true" /> MUA SẮM</h4>
          <Link to="/products">Tất cả sản phẩm</Link>
          <Link to="/products?sort=popular">Sản phẩm bán chạy</Link>
          <Link to="/#thanh-phan">Thành phần</Link>
          <Link to="/wishlist">Sản phẩm yêu thích</Link>
          <Link to="/ma-giam-gia">Mã giảm giá</Link>
        </div>
        <div>
          <h4><Compass aria-hidden="true" /> KHÁM PHÁ</h4>
          <Link to="/skin-analysis">Phân tích da</Link>
          <Link to="/skin-advisor">Trợ lý da AI</Link>
          <Link to="/cau-chuyen">Câu chuyện sandwich beauty</Link>
          <Link to="/cam-ket">Cam kết của chúng tôi</Link>
        </div>
        <div>
          <h4><LifeBuoy aria-hidden="true" /> HỖ TRỢ</h4>
          <Link to="/giao-hang-doi-tra">Giao hàng và đổi trả</Link>
          <Link to="/cau-hoi-thuong-gap">Câu hỏi thường gặp</Link>
          <Link to="/orders">Đơn hàng của tôi</Link>
        </div>
        <div className="footer-contact">
          <h4><Headphones aria-hidden="true" /> LIÊN HỆ</h4>
          {hotline && <p><Phone size={15} /> <a href={phoneHref(hotline)}>{hotline}</a></p>}
          {STORE_INFO.zalo && <p><MessageCircle size={15} /> <a href={zaloHref(STORE_INFO.zalo)} target="_blank" rel="noreferrer">{STORE_INFO.zalo === hotline ? "Nhắn Zalo" : `Zalo ${STORE_INFO.zalo}`}</a></p>}
          {email && <p><Mail size={15} /> <a href={`mailto:${email}`}>{email.split("@")[0]}@<wbr />{email.split("@")[1]}</a></p>}
          {address && <p><MapPin size={15} /> {mapHref() ? <a href={mapHref()} target="_blank" rel="noreferrer">{address}</a> : address}</p>}
          {workingHours && <p><Clock size={15} /> {workingHours}</p>}
          <Link to="/lien-he" className="footer-contact-cta">Gửi tin nhắn cho chúng tôi</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 sandwich beauty, bảo lưu mọi quyền</span>
        <span className="fx-made">Chăm chút bằng <Heart aria-hidden="true" /> cho làn da Việt</span>
        <span className="fx-pay" aria-label="Phương thức thanh toán: VNPay, ZaloPay, COD"><b>VNPay</b><b>ZaloPay</b><b>COD</b></span>
      </div>
    </footer>
  );
}
