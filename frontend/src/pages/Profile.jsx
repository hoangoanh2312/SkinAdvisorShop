import { BadgeCheck, Heart, LayoutDashboard, LockKeyhole, LogOut, Mail, MailWarning, Package, Phone, ScanFace, Ticket, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { requestGoogleCode } from "../utils/googleCodePopup";
import axiosClient, { apiErrorMessage } from "../api/axiosClient";
import PasswordRules from "../components/common/PasswordRules";
import { NAME_MESSAGE, PHONE_MESSAGE, normalizeFullName, normalizeVnPhone, passwordMessage, passwordProblems } from "../utils/inputPolicy";

// Dòng email trong hồ sơ: hiện trạng thái xác minh và nút gửi lại email ngay tại chỗ
function EmailField({ user }) {
  const [state, setState] = useState({ busy: false, message: "", error: "" });
  // Tài khoản quản trị do hệ thống cấp, không cần bước xác minh email như khách hàng
  const verified = user.emailVerified || user.role === "admin";
  const resend = async () => {
    setState({ busy: true, message: "", error: "" });
    try { const { data } = await axiosClient.post("/auth/resend-verification", {}, { sessionProtected: true }); setState({ busy: false, message: data.message, error: "" }); }
    catch (error) { setState({ busy: false, message: "", error: apiErrorMessage(error, "Chưa gửi được email xác minh") }); }
  };
  return <div className="account-field" aria-live="polite">
    <span className="account-label">Email</span>
    <div className="account-email">
      <div className="input-icon is-readonly"><Mail /><input value={user.email} readOnly aria-label="Email" /></div>
      {verified ? <span className="account-badge ok"><BadgeCheck /> Đã xác minh</span> : <span className="account-badge warn"><MailWarning /> Chưa xác minh</span>}
    </div>
    {!verified && <div className="account-verify"><p>Xác minh email để bảo vệ tài khoản và lấy lại mật khẩu khi cần</p><button type="button" className="btn btn-light btn-small" disabled={state.busy} onClick={resend}>{state.busy ? "Đang gửi..." : "Gửi email xác minh"}</button></div>}
    {state.message && <p className="form-success">{state.message}</p>}{state.error && <p className="form-error">{state.error}</p>}
  </div>;
}

const SKIN_LABEL = { oily: "Da dầu", dry: "Da khô", combination: "Da hỗn hợp", normal: "Da thường", sensitive: "Da nhạy cảm" };

function ProfileForm({ user, updateProfile, googleSlot }) {
  const [form, setForm] = useState({ fullName: user.fullName || "", phone: user.phone || "" });
  const [state, setState] = useState({ busy: false, message: "", error: "" });
  const submit = async (event) => {
    event.preventDefault();
    if (!normalizeFullName(form.fullName)) return setState({ busy: false, message: "", error: `${NAME_MESSAGE}.` });
    if (form.phone && !normalizeVnPhone(form.phone)) return setState({ busy: false, message: "", error: `${PHONE_MESSAGE}.` });
    setState({ busy: true, message: "", error: "" });
    try { await updateProfile(form); setState({ busy: false, message: "Đã lưu thông tin", error: "" }); }
    catch (error) { setState({ busy: false, message: "", error: apiErrorMessage(error, "Không thể cập nhật hồ sơ") }); }
  };
  return <form className="profile-section account-card" onSubmit={submit}><div className="account-card-head"><h2>Hồ sơ cá nhân</h2><p>Thông tin dùng để giao hàng và liên hệ với bạn</p></div>
    <label>Họ và tên<div className="input-icon"><UserRound /><input required maxLength="60" autoComplete="name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div></label>
    <label>Số điện thoại<div className="input-icon"><Phone /><input type="tel" inputMode="numeric" maxLength="10" placeholder="VD: 0912345678" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} aria-invalid={Boolean(form.phone) && !normalizeVnPhone(form.phone)} /></div>{form.phone && !normalizeVnPhone(form.phone) && <small className="field-error">{PHONE_MESSAGE}</small>}</label>
    <EmailField user={user} />
    {user.role !== "admin" && <div className="account-field"><span className="account-label">Loại da</span><div className="account-inline"><span>{user.skinProfile?.skinType ? SKIN_LABEL[user.skinProfile.skinType] || user.skinProfile.skinType : "Chưa có"}</span><Link to="/skin-analysis">{user.skinProfile?.skinType ? "Phân tích lại" : "Phân tích da ngay"}</Link></div></div>}
    {googleSlot}
    {state.error && <p className="form-error" role="alert">{state.error}</p>}{state.message && <p className="form-success" role="status">{state.message}</p>}
    <button className="btn btn-dark" disabled={state.busy}>{state.busy ? "Đang lưu..." : "Lưu thông tin"}</button>
  </form>;
}

function PasswordForm({ changePassword, hasGoogle }) {
  const empty = { currentPassword: "", newPassword: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [state, setState] = useState({ busy: false, message: "", error: "" });
  const submit = async (event) => {
    event.preventDefault();
    const problems = passwordProblems(form.newPassword);
    if (problems.length) return setState({ busy: false, message: "", error: `${passwordMessage(problems)}.` });
    if (form.newPassword !== form.confirm) return setState({ busy: false, message: "", error: "Mật khẩu xác nhận chưa khớp" });
    setState({ busy: true, message: "", error: "" });
    try { await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword }); setForm(empty); setState({ busy: false, message: "Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.", error: "" }); }
    catch (error) { setState({ busy: false, message: "", error: apiErrorMessage(error, "Không thể đổi mật khẩu") }); }
  };
  const field = (name, label, auto) => <label>{label}<div className="input-icon"><LockKeyhole /><input type="password" required maxLength="72" autoComplete={auto} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} /></div></label>;
  return <form className="profile-section account-card" onSubmit={submit}><div className="account-card-head"><h2>Đổi mật khẩu</h2><p>Mật khẩu mới cần ít nhất 8 ký tự, có chữ in hoa và ký tự đặc biệt</p></div>
    {hasGoogle && <p className="profile-hint">Nếu bạn tạo tài khoản bằng Google và chưa có mật khẩu, hãy dùng <Link to="/forgot-password">Quên mật khẩu</Link> để tạo mật khẩu</p>}
    {field("currentPassword", "Mật khẩu hiện tại", "current-password")}
    {field("newPassword", "Mật khẩu mới", "new-password")}
    <PasswordRules value={form.newPassword} id="new-password-rules" />
    {field("confirm", "Nhập lại mật khẩu mới", "new-password")}
    {state.error && <p className="form-error" role="alert">{state.error}</p>}{state.message && <p className="form-success" role="status">{state.message}</p>}
    <button className="btn btn-dark" disabled={state.busy}>{state.busy ? "Đang lưu..." : "Đổi mật khẩu"}</button>
  </form>;
}

export default function Profile() {
  const { user, logout, linkGoogle, updateProfile, changePassword } = useAuth(); const navigate = useNavigate(); const location = useLocation(); const isAdmin = user.role === "admin";
  const [tab, setTab] = useState(location.hash === "#mat-khau" ? "password" : "profile");
  useEffect(() => { setTab(location.hash === "#mat-khau" ? "password" : "profile"); }, [location.hash]);
  const [googleBusy, setGoogleBusy] = useState(false), [googleMessage, setGoogleMessage] = useState("");
  const connectGoogle = async () => { if (googleBusy) return; setGoogleBusy(true); setGoogleMessage(""); try { await linkGoogle(await requestGoogleCode()); setGoogleMessage("Đã liên kết tài khoản Google"); } catch (error) { setGoogleMessage(error.response?.data?.message || "Không thể liên kết Google. Vui lòng thử lại."); } finally { setGoogleBusy(false); } };
  const googleSlot = isAdmin ? null : <div className="account-field"><span className="account-label">Tài khoản Google</span><div className="account-inline">{user.hasGoogle ? <span className="account-badge ok"><BadgeCheck /> Đã liên kết</span> : <><span>Chưa liên kết</span><button type="button" className="btn btn-light btn-small" disabled={googleBusy} onClick={connectGoogle}>{googleBusy ? "Đang liên kết..." : "Liên kết Google"}</button></>}</div>{googleMessage && <p role="status" className="account-note">{googleMessage}</p>}</div>;
  const go = (next) => { setTab(next); navigate(next === "password" ? "#mat-khau" : "#", { replace: true }); };
  return <div className="container account-page">
    <aside className="account-side">
      <div className="account-id"><div className="profile-avatar">{user.fullName?.[0] || "S"}</div><div><h1>{user.fullName}</h1><p>{isAdmin ? "Quản trị viên" : <>Khách hàng{user.phone ? `, ${user.phone}` : ""}</>}</p></div></div>
      <nav className="account-nav" aria-label="Tài khoản">
        <button type="button" className={tab === "profile" ? "active" : ""} aria-current={tab === "profile" ? "page" : undefined} onClick={() => go("profile")}><UserRound /> Hồ sơ cá nhân</button>
        <button type="button" className={tab === "password" ? "active" : ""} aria-current={tab === "password" ? "page" : undefined} onClick={() => go("password")}><LockKeyhole /> Đổi mật khẩu</button>
        {isAdmin ? <Link to="/admin"><LayoutDashboard /> Trang quản trị</Link> : <>
          <Link to="/orders"><Package /> Đơn hàng của tôi</Link>
          <Link to="/wishlist"><Heart /> Sản phẩm yêu thích</Link>
          <Link to="/ma-giam-gia"><Ticket /> Ví mã giảm giá</Link>
          <Link to="/skin-analysis"><ScanFace /> Phân tích da</Link>
        </>}
        <button type="button" className="account-logout" onClick={() => { logout(); navigate("/"); }}><LogOut /> Đăng xuất</button>
      </nav>
    </aside>
    <section className="account-main">
      {tab === "profile" ? <ProfileForm key={user._id} user={user} updateProfile={updateProfile} googleSlot={googleSlot} /> : <PasswordForm changePassword={changePassword} hasGoogle={user.hasGoogle} />}
    </section>
  </div>;
}
