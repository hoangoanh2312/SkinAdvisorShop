import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Ban, BookOpenCheck, CheckCircle2, ChevronDown, Clock3, CreditCard, Gift, Heart, KeyRound, Landmark, Mail, MapPin,
  MessageCircleHeart, MessageCircleQuestion, Package, PackageCheck, Phone, RotateCcw, ScanFace, ShieldCheck,
  ShoppingCart, Sparkles, Star, TicketPercent, Truck, Wallet, XCircle, Boxes, BadgeDollarSign, EyeOff, Lock, Bot, Award, HeartHandshake,
} from "lucide-react";
import axiosClient from "../api/axiosClient";
import { STORE_INFO, hasContact } from "../config/storeInfo";

// Nội dung các trang này mô tả đúng cách hệ thống đang vận hành (phí vận chuyển, trạng thái đơn,
// thời gian giữ hàng, quy trình trả hàng trong trang quản trị), không phải văn bản mẫu.

// art (tuỳ chọn): [Biểu tượng chính, biểu tượng phụ 1, biểu tượng phụ 2] để vẽ cụm hình trang trí bên phải tiêu đề
function InfoShell({ eyebrow, title, intro, art, children }) {
  const [MainIcon, SubIcon1, SubIcon2] = art || [];
  return (
    <main className="container info-page">
      <nav className="info-breadcrumb" aria-label="Đường dẫn"><Link to="/">Trang chủ</Link><span aria-hidden="true">/</span><span>{title}</span></nav>
      <header className={`info-head ${art ? "has-art" : ""}`}>
        <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{intro && <p>{intro}</p>}</div>
        {art && <div className="info-art" aria-hidden="true">
          <span className="info-art-main"><MainIcon /></span>
          <span className="info-art-sub info-art-sub-1"><SubIcon1 /></span>
          <span className="info-art-sub info-art-sub-2"><SubIcon2 /></span>
          <span className="info-art-star">✦</span>
        </div>}
      </header>
      <div className="info-body">{children}</div>
      <ContactBox />
    </main>
  );
}

export function ContactBox() {
  if (!hasContact()) return null;
  const { hotline, email, address, workingHours } = STORE_INFO;
  return (
    <aside className="info-contact" aria-label="Liên hệ hỗ trợ">
      <h2>Liên hệ hỗ trợ</h2>
      {hotline && <p><Phone size={16} /> Hotline: <a href={`tel:${hotline.replace(/\s/g, "")}`}>{hotline}</a></p>}
      {email && <p><Mail size={16} /> Email: <a href={`mailto:${email}`}>{email}</a></p>}
      {address && <p><MapPin size={16} /> {address}</p>}
      {workingHours && <p>Thời gian hỗ trợ: {workingHours}</p>}
    </aside>
  );
}

const contactLine = () => {
  const { hotline, email } = STORE_INFO;
  if (hotline && email) return <>qua hotline <a href={`tel:${hotline.replace(/\s/g, "")}`}>{hotline}</a> hoặc email <a href={`mailto:${email}`}>{email}</a></>;
  if (hotline) return <>qua hotline <a href={`tel:${hotline.replace(/\s/g, "")}`}>{hotline}</a></>;
  if (email) return <>qua email <a href={`mailto:${email}`}>{email}</a></>;
  return <>qua kênh hỗ trợ của cửa hàng</>;
};

export function ShippingReturnsPage() {
  const { returnDays, paymentHoldMinutes, bankTransferHoldHours } = STORE_INFO;
  return (
    <InfoShell eyebrow="HỖ TRỢ KHÁCH HÀNG" title="Giao hàng và đổi trả" intro="Cách đơn hàng được xử lý từ lúc đặt đến khi bạn nhận hàng, và cách yêu cầu trả hàng" art={[Truck, Package, Heart]}>
      {/* Ba điểm chính tóm tắt nhanh (số liệu lấy từ cấu hình cửa hàng) */}
      <ul className="info-highlights">
        <li className="tone-rose"><Truck aria-hidden="true" /><strong>Miễn phí giao hàng</strong><span>Cho mọi đơn hàng</span></li>
        <li className="tone-butter"><Clock3 aria-hidden="true" /><strong>Giữ hàng cho bạn</strong><span>{paymentHoldMinutes} phút với ZaloPay, {bankTransferHoldHours} giờ với chuyển khoản</span></li>
        <li className="tone-sage"><RotateCcw aria-hidden="true" /><strong>Trả hàng {returnDays} ngày</strong><span>Kể từ khi nhận hàng</span></li>
      </ul>
      <section>
        <h2><Truck className="info-h-icon" aria-hidden="true" /> Phí vận chuyển</h2>
        <p>Miễn phí vận chuyển cho mọi đơn hàng. Tổng tiền bạn thấy ở bước thanh toán là số tiền cuối cùng cần trả.</p>
      </section>
      <section>
        <h2><Package className="info-h-icon" aria-hidden="true" /> Các bước xử lý đơn hàng</h2>
        {/* Dòng thời gian: mỗi bước một biểu tượng, nối với nhau bằng đường kẻ */}
        <ol className="info-steps info-timeline">
          <li><span className="info-timeline-icon"><Clock3 aria-hidden="true" /></span><strong>Chờ xác nhận</strong>: đơn vừa được tạo, hàng đã được giữ riêng cho bạn trong kho</li>
          <li><span className="info-timeline-icon"><PackageCheck aria-hidden="true" /></span><strong>Đang chuẩn bị</strong>: cửa hàng đã xác nhận và đóng gói đơn hàng</li>
          <li><span className="info-timeline-icon"><Truck aria-hidden="true" /></span><strong>Đang giao</strong>: đơn đã được bàn giao cho đơn vị vận chuyển</li>
          <li><span className="info-timeline-icon"><CheckCircle2 aria-hidden="true" /></span><strong>Hoàn thành</strong>: bạn đã nhận hàng; từ lúc này bạn có thể viết đánh giá sản phẩm</li>
        </ol>
        <p>Bạn theo dõi trạng thái trong mục <Link to="/orders">Đơn hàng của tôi</Link>. Thời gian giao phụ thuộc đơn vị vận chuyển và địa chỉ nhận hàng.</p>
      </section>
      <section>
        <h2><CreditCard className="info-h-icon" aria-hidden="true" /> Thanh toán và thời gian giữ hàng</h2>
        <ul className="info-pay">
          <li><Wallet aria-hidden="true" />Thanh toán khi nhận hàng (COD): đơn được ghi nhận ngay, không cần trả trước</li>
          <li><CreditCard aria-hidden="true" />Thanh toán qua ZaloPay: hàng được giữ {paymentHoldMinutes} phút để bạn hoàn tất thanh toán</li>
          <li><Landmark aria-hidden="true" />Chuyển khoản ngân hàng: hàng được giữ {bankTransferHoldHours} giờ để bạn chuyển khoản và gửi xác nhận</li>
        </ul>
        <p>Quá thời gian trên mà chưa thanh toán, đơn sẽ tự hủy và sản phẩm được trả lại kho cho khách khác. Nếu thanh toán không thành công, đơn cũng được hủy ngay.</p>
      </section>
      <section>
        <h2><XCircle className="info-h-icon" aria-hidden="true" /> Hủy đơn hàng</h2>
        <p>Bạn tự hủy được khi đơn còn ở trạng thái Chờ xác nhận, bằng nút Hủy đơn hàng trong trang chi tiết đơn. Sau khi cửa hàng đã xác nhận, vui lòng liên hệ hỗ trợ để được xử lý.</p>
      </section>
      <section>
        <h2><RotateCcw className="info-h-icon" aria-hidden="true" /> Trả hàng và hoàn tiền</h2>
        <ol className="info-steps info-numbered">
          <li>Liên hệ {contactLine()} trong vòng {returnDays} ngày kể từ khi nhận hàng, kèm mã đơn hàng và lý do trả hàng</li>
          <li>Cửa hàng tạo hồ sơ trả hàng và xem xét yêu cầu (được duyệt hoặc từ chối kèm lý do)</li>
          <li>Khi yêu cầu được duyệt, bạn gửi sản phẩm về; cửa hàng kiểm tra tình trạng khi nhận lại</li>
          <li>Cửa hàng hoàn tiền và ghi mã giao dịch hoàn tiền vào hồ sơ để đối soát</li>
        </ol>
        <p>Sản phẩm còn nguyên vẹn được nhập lại kho; sản phẩm đã mở hoặc hư hỏng vẫn được ghi nhận nhưng không bán lại.</p>
      </section>
    </InfoShell>
  );
}

// Mỗi câu hỏi: [câu hỏi, trả lời, biểu tượng minh họa]
const FAQ = [
  ["Phân tích da bằng AI có lưu ảnh khuôn mặt của tôi không?", "Không. Ảnh chỉ được dùng trong lúc phân tích. Hệ thống chỉ lưu kết quả như loại da, điểm các chỉ số và số nốt mụn để bạn xem lại trong lịch sử.", ScanFace],
  ["Kết quả phân tích da chính xác đến đâu?", "Chỉ số mụn được đếm bằng mô hình phát hiện mụn tự huấn luyện; các chỉ số khác do Gemini ước lượng từ ảnh. Kết quả dùng để tham khảo khi chọn mỹ phẩm, không thay thế chẩn đoán của bác sĩ da liễu.", ShieldCheck],
  ["Cửa hàng có những cách thanh toán nào?", "Thanh toán khi nhận hàng (COD), ví ZaloPay và chuyển khoản ngân hàng qua mã VietQR. Phương thức nào đang tạm ngừng sẽ không hiện ở bước thanh toán.", CreditCard],
  ["Tôi chọn thanh toán trực tuyến nhưng chưa trả tiền thì sao?", `Hàng được giữ ${STORE_INFO.paymentHoldMinutes} phút với ZaloPay và ${STORE_INFO.bankTransferHoldHours} giờ với chuyển khoản. Quá thời gian này đơn tự hủy và sản phẩm được trả lại kho.`, Clock3],
  ["Vì sao tôi không đặt được số lượng mong muốn?", "Hệ thống chỉ bán trong phạm vi tồn kho thực tế. Nếu có khách khác vừa đặt trước, bạn sẽ được báo chính xác số lượng còn lại để điều chỉnh giỏ hàng.", ShoppingCart],
  ["Phí vận chuyển là bao nhiêu?", "Miễn phí vận chuyển cho mọi đơn hàng.", Truck],
  ["Làm sao để hủy đơn?", "Vào Đơn hàng của tôi, mở đơn đang ở trạng thái Chờ xác nhận và bấm Hủy đơn hàng. Đơn đã được xác nhận thì cần liên hệ hỗ trợ.", Ban],
  ["Vì sao tôi chưa viết được đánh giá?", "Chỉ khách đã nhận hàng (đơn ở trạng thái Hoàn thành) mới viết được đánh giá cho sản phẩm trong đơn đó, để đánh giá phản ánh trải nghiệm thật.", Star],
  ["Mã giảm giá dùng như thế nào?", "Nhập mã ở bước thanh toán. Mỗi mã có thời hạn, giá trị đơn tối thiểu và giới hạn số lượt dùng; hệ thống kiểm tra lại các điều kiện này khi tạo đơn.", TicketPercent],
  ["Tôi quên mật khẩu thì làm sao?", "Chọn Quên mật khẩu ở trang đăng nhập và nhập email đã đăng ký. Liên kết đặt lại mật khẩu có hiệu lực trong 30 phút.", KeyRound],
];

export function FaqPage() {
  const [open, setOpen] = useState(0);
  return (
    <InfoShell eyebrow="HỖ TRỢ KHÁCH HÀNG" title="Câu hỏi thường gặp" intro="Giải đáp nhanh về phân tích da, đặt hàng, thanh toán và tài khoản" art={[MessageCircleQuestion, Sparkles, Gift]}>
      <div className="info-faq">
        {FAQ.map(([q, a, Icon], index) => (
          <section key={q} className={open === index ? "is-open" : ""} style={{ animationDelay: `${index * 60}ms` }}>
            <h2><button type="button" aria-expanded={open === index} onClick={() => setOpen(open === index ? -1 : index)}><span className="info-faq-icon"><Icon aria-hidden="true" /></span><span className="info-faq-q">{q}</span><ChevronDown aria-hidden="true" /></button></h2>
            {open === index && <p>{a}</p>}
          </section>
        ))}
      </div>
      <p className="info-note"><MessageCircleHeart className="info-note-icon" aria-hidden="true" /> Chưa thấy câu trả lời bạn cần? Hãy trò chuyện với <Link to="/skin-advisor">Trợ lý da AI</Link> hoặc liên hệ cửa hàng {contactLine()}.</p>
    </InfoShell>
  );
}

// Ảnh trang trí lấy từ chính sản phẩm đang bán (không dùng ảnh mẫu bên ngoài).
// Lỗi mạng hoặc chưa có sản phẩm thì các khung ảnh hiện nền màu, trang vẫn đọc bình thường.
function useStoryImages(count = 3) {
  const [images, setImages] = useState([]);
  useEffect(() => {
    let alive = true;
    axiosClient.get("/products", { params: { limit: 12, sellableOnly: true } })
      .then(({ data }) => {
        const seen = new Set();
        const picked = [];
        for (const product of data?.data?.products || []) {
          const url = product.images?.[0];
          if (!url || seen.has(product.brand)) continue; // mỗi thương hiệu một ảnh cho đa dạng
          seen.add(product.brand);
          picked.push({ url, name: product.name });
          if (picked.length === count) break;
        }
        if (alive) setImages(picked);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [count]);
  return images;
}

const STORY_STEPS = [
  { icon: ScanFace, tone: "rose", title: "Phân tích da từ một tấm ảnh", text: "Chấm sáu chỉ số và khoanh từng nốt mụn" },
  { icon: MessageCircleHeart, tone: "butter", title: "Trợ lý da AI", text: "Trò chuyện và gợi ý sản phẩm theo loại da, vấn đề da và thành phần cần tránh" },
  { icon: Sparkles, tone: "sage", title: "Chu trình bốn bước", text: "Chỉ gợi ý từ những sản phẩm đang bán và còn hàng" },
  { icon: BookOpenCheck, tone: "peach", title: "Thành phần có nguồn", text: "Thông tin thành phần kèm nguồn tham khảo để bạn tự kiểm chứng" },
];

export function AboutPage() {
  const images = useStoryImages(3);
  return (
    <InfoShell eyebrow="VỀ CHÚNG TÔI" title="Câu chuyện sandwich beauty" intro="Hiểu làn da trước, chọn mỹ phẩm sau">
      <div className="story-gallery" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <div key={index} className={`story-arch story-arch-${index + 1}`}>
            {images[index] && <img src={images[index].url} alt="" loading="lazy" />}
          </div>
        ))}
        <span className="story-sparkle story-sparkle-1" />
        <span className="story-sparkle story-sparkle-2" />
        <span className="story-sparkle story-sparkle-3" />
      </div>
      <section>
        <h2>Vì sao có sandwich beauty</h2>
        <p>Nhiều người mua mỹ phẩm theo lời quảng cáo hoặc theo người khác, rồi mới phát hiện sản phẩm không hợp với làn da của mình. sandwich beauty được xây dựng để đảo lại thứ tự đó: giúp bạn hiểu làn da của mình trước, sau đó mới chọn sản phẩm.</p>
      </section>
      <section>
        <h2>Cách chúng tôi làm</h2>
        <ul className="story-steps">
          {STORY_STEPS.map(({ icon: Icon, tone, title, text }, index) => (
            <li key={title} className={`story-step story-tone-${tone}`} style={{ animationDelay: `${index * 110}ms` }}>
              <span className="story-step-icon"><Icon size={24} aria-hidden="true" /></span>
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="story-project">
        <h2>Về dự án</h2>
        <p>sandwich beauty là sản phẩm của đồ án tốt nghiệp “Xây dựng website bán mỹ phẩm tích hợp trợ lý ảo phân tích da và gợi ý sản phẩm cá nhân hóa” do Trần Hoàng Oanh thực hiện năm 2026.</p>
      </section>
    </InfoShell>
  );
}

export function CommitmentsPage() {
  // Mỗi cam kết: [tiêu đề, biểu tượng, mô tả]
  const items = [
    ["Không bán vượt tồn kho", Boxes, "Mỗi đơn chỉ được tạo khi kho còn đủ hàng; nhiều người đặt cùng lúc vẫn không bị bán quá số lượng thực tế."],
    ["Giá được kiểm tra lại khi đặt hàng", BadgeDollarSign, "Giá, mã giảm giá và tồn kho luôn được máy chủ xác nhận lại tại thời điểm tạo đơn, không dựa vào dữ liệu cũ trong giỏ hàng."],
    ["Thông tin thành phần có nguồn", BookOpenCheck, "Mô tả công dụng thành phần đi kèm đường dẫn nguồn tham khảo để bạn tự kiểm chứng."],
    ["AI minh bạch về giới hạn", Bot, "Kết quả phân tích luôn ghi rõ là tham khảo, kèm độ tin cậy và chất lượng ảnh; không đưa ra chẩn đoán y khoa."],
    ["Không lưu ảnh khuôn mặt", EyeOff, "Ảnh dùng để phân tích da không được lưu lại; chỉ kết quả phân tích được lưu vào lịch sử của bạn."],
    ["Bảo vệ tài khoản", Lock, "Mật khẩu được mã hóa một chiều, liên kết đặt lại mật khẩu có hạn dùng, và đổi mật khẩu sẽ đăng xuất các phiên đăng nhập cũ."],
    ["Đánh giá từ người đã mua", Award, "Chỉ khách đã nhận hàng mới được đánh giá sản phẩm, để đánh giá phản ánh trải nghiệm thật."],
  ];
  return (
    <InfoShell eyebrow="VỀ CHÚNG TÔI" title="Cam kết của chúng tôi" intro="Những điều website thực sự làm để bạn mua sắm an tâm" art={[ShieldCheck, HeartHandshake, Star]}>
      <div className="info-commitments">
        {items.map(([title, Icon, text], index) => (
          <section key={title} className={`commit-tone-${index % 4}`} style={{ animationDelay: `${index * 80}ms` }}>
            <div className="commit-top"><span className="commit-icon"><Icon aria-hidden="true" /></span><span className="commit-num" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span></div>
            <h2>{title}</h2><p>{text}</p>
          </section>
        ))}
      </div>
      {/* Lời kết dạng thẻ chuyển màu */}
      <section className="commit-promise">
        <HeartHandshake aria-hidden="true" />
        <div><h2>Mua sắm an tâm cùng sandwich beauty</h2><p>Có điều gì chưa đúng với cam kết, hãy <Link to="/lien-he">gửi tin nhắn cho chúng tôi</Link> để được hỗ trợ.</p></div>
      </section>
    </InfoShell>
  );
}
