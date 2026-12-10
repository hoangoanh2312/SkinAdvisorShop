import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

// Linh vật "Trợ lý AI" nổi ở góc phải dưới màn hình (thay cho mục "Trợ lý AI" trên menu).
// - Cứ khoảng 3 giây: vẫy tay và bật bong bóng hỏi thăm một lần, mỗi lần một câu khác (GREETINGS).
// - Bấm vào robot hoặc bong bóng sẽ mở /skin-advisor.
// - Nút × tắt bong bóng trong phiên hiện tại, robot vẫn còn.
// - Ẩn trên chính trang trợ lý và với tài khoản quản trị.
const GREETINGS = [
  "Chào bạn! 👋 Da bạn hiện đang cần gì?",
  "Hôm nay da bạn thế nào? 🌸",
  "Cần mình gợi ý sản phẩm không? ✨",
  "Da dầu, da khô hay da mụn? Hỏi mình nhé 💬",
];
const GREET_EVERY_MS = 3000; // khớp với chu kỳ vẫy tay 3s trong CSS (ai-wave)
const BUBBLE_KEY = "ai-mascot-greet";

export default function AiMascot() {
  const { pathname } = useLocation();
  const { user, loading } = useAuth();
  const [bubble, setBubble] = useState(() => sessionStorage.getItem(BUBBLE_KEY) !== "off");
  const [turn, setTurn] = useState(0); // tăng mỗi 3s: đổi câu chào và chạy lại hiệu ứng bật lên (qua key)
  const hidden = loading || user?.role === "admin" || pathname.startsWith("/skin-advisor");

  useEffect(() => {
    if (hidden || !bubble) return undefined;
    const timer = setInterval(() => setTurn((value) => value + 1), GREET_EVERY_MS);
    return () => clearInterval(timer);
  }, [hidden, bubble]);

  if (hidden) return null;
  const hideBubble = () => { sessionStorage.setItem(BUBBLE_KEY, "off"); setBubble(false); };

  return (
    <div className="ai-mascot">
      {bubble && <div className="ai-mascot-bubble" key={turn} role="status" aria-live="off">
        <Link to="/skin-advisor">{GREETINGS[turn % GREETINGS.length]}</Link>
        <button type="button" onClick={hideBubble} aria-label="Ẩn lời chào"><X /></button>
      </div>}
      <Link to="/skin-advisor" className="ai-mascot-bot" aria-label="Mở trợ lý da AI">
        <svg viewBox="0 0 120 130" aria-hidden="true">
          <defs>
            <linearGradient id="aiBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e07fa2" /><stop offset="1" stopColor="#9a3560" /></linearGradient>
            <linearGradient id="aiFace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#fdeef3" /></linearGradient>
          </defs>
          {/* ăng-ten hình trái tim */}
          <line x1="60" y1="20" x2="60" y2="12" stroke="#9a3560" strokeWidth="3.5" strokeLinecap="round" />
          <path className="ai-mascot-antenna" d="M60 14C55 10 53.5 7 55.8 4.6C57.8 2.7 59.4 3.8 60 5.4C60.6 3.8 62.2 2.7 64.2 4.6C66.5 7 65 10 60 14Z" fill="#ff8fb3" />
          {/* tay trái ngắn đứng yên */}
          <rect x="22" y="92" width="13" height="22" rx="6.5" fill="url(#aiBody)" transform="rotate(28 28 94)" />
          {/* tay phải vẫy, xoay quanh vai */}
          <g className="ai-mascot-arm"><rect x="86" y="68" width="13" height="27" rx="6.5" fill="url(#aiBody)" /><circle cx="92.5" cy="66" r="8.5" fill="#fff1f5" stroke="#9a3560" strokeWidth="3" /></g>
          {/* thân tròn nhỏ, tim giữa ngực đập nhẹ */}
          <rect x="33" y="84" width="54" height="38" rx="19" fill="url(#aiBody)" />
          <path className="ai-mascot-heart" d="M60 112C52 106 50 101 53 98C56 95 59 97 60 99C61 97 64 95 67 98C70 101 68 106 60 112Z" fill="#ffe3ec" />
          {/* tai tròn hai bên */}
          <circle cx="13" cy="54" r="8" fill="#f9d77e" /><circle cx="107" cy="54" r="8" fill="#f9d77e" />
          {/* đầu to tròn và mặt màn hình */}
          <rect x="14" y="18" width="92" height="72" rx="34" fill="url(#aiBody)" />
          <rect x="24" y="29" width="72" height="51" rx="25" fill="url(#aiFace)" />
          {/* mắt to long lanh có đốm sáng */}
          <g className="ai-mascot-eyes">
            <ellipse cx="45" cy="52" rx="7" ry="8.5" fill="#2b1a22" /><ellipse cx="75" cy="52" rx="7" ry="8.5" fill="#2b1a22" />
            <circle cx="47.5" cy="48.5" r="2.6" fill="#fff" /><circle cx="77.5" cy="48.5" r="2.6" fill="#fff" />
            <circle cx="43" cy="55.5" r="1.3" fill="#fff" /><circle cx="73" cy="55.5" r="1.3" fill="#fff" />
          </g>
          {/* má hồng và miệng cười kiểu "w" */}
          <ellipse cx="34" cy="64" rx="6.5" ry="4" fill="#ff9dbd" opacity=".75" /><ellipse cx="86" cy="64" rx="6.5" ry="4" fill="#ff9dbd" opacity=".75" />
          <path d="M53 64q3.5 4 7 0q3.5 4 7 0" fill="none" stroke="#2b1a22" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </div>
  );
}
