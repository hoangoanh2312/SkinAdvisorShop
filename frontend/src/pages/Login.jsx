// Đăng nhập bằng email/mật khẩu hoặc Google. AuthShell là khung hai cột dùng chung cho các trang tài khoản.
import { Eye, LockKeyhole, Mail } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { apiErrorMessage } from "../api/axiosClient";
import { requestGoogleCode } from "../utils/googleCodePopup";
import "../google-auth.css";
import BrandLogo from "../components/layout/BrandLogo";
export default function Login() {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState(""); const [submitting, setSubmitting] = useState(false);
  const { login, loginWithGoogle } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const submit = async (event) => { event.preventDefault(); setError(""); setSubmitting(true); try { await login({ email, password }); navigate(location.state?.from || "/profile", { replace: true }); } catch (requestError) { setError(apiErrorMessage(requestError, "Không thể đăng nhập. Vui lòng thử lại.")); } finally { setSubmitting(false); } };
  const googleSubmit = async () => { if (submitting) return; setError(""); setSubmitting(true); try { const code = await requestGoogleCode(); await loginWithGoogle(code); navigate(location.state?.from || "/profile", { replace: true }); } catch (requestError) { setError(requestError.response || requestError.request ? apiErrorMessage(requestError, "Không thể đăng nhập Google. Vui lòng thử lại.") : (requestError.message === "GOOGLE_NOT_CONFIGURED" ? "Đăng nhập Google chưa được cấu hình trên website" : "Không thể đăng nhập Google. Vui lòng thử lại.")); } finally { setSubmitting(false); } };
  return <AuthShell title="Chào mừng bạn trở lại" text="Đăng nhập để tiếp tục hành trình chăm sóc làn da">
    <form onSubmit={submit}>
      <label>Email<div className="input-icon"><Mail /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tenban@gmail.com" /></div></label>
      <label>Mật khẩu<div className="input-icon"><LockKeyhole /><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Nhập mật khẩu" /><Eye /></div></label>
      {error && <p className="form-error">{error}</p>}
      <button className="btn btn-dark full" disabled={submitting}>{submitting ? "Đang đăng nhập..." : "Đăng nhập"}</button>
      <button type="button" className="btn btn-light full google-login-button" disabled={submitting} onClick={googleSubmit}>{submitting ? "Vui lòng chờ..." : "Tiếp tục với Google"}</button>
      <p className="auth-switch"><Link to="/forgot-password">Quên mật khẩu?</Link></p>
      <p className="auth-switch">Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link></p>
    </form>
  </AuthShell>;
}
export function AuthShell({ title, text, children }) { return <div className="auth-page"><div className="auth-visual"><div><BrandLogo light /><blockquote>“Hiểu làn da,<br />yêu chính mình.”</blockquote><p>Khám phá vẻ đẹp tự nhiên cùng những lựa chọn chăm sóc được thiết kế riêng</p></div></div><div className="auth-form"><span className="eyebrow">THÀNH VIÊN sandwich beauty</span><h1>{title}</h1><p>{text}</p>{children}</div></div>; }
