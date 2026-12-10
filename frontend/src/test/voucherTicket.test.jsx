import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import VoucherTicket from "../components/voucher/VoucherTicket";
import { previewDiscount } from "../components/voucher/voucherUtils";

const voucher = { _id: "v1", code: "CHAOBAN10", description: "Ưu đãi chào bạn mới", discountType: "percent", discountValue: 10, minOrderValue: 300000, maxDiscount: 50000, perUserLimit: 1, remaining: null, startDate: "2026-11-01T00:00:00Z", endDate: "2099-12-31T00:00:00Z", status: "available" };

describe("VoucherTicket", () => {
  it("hiển thị mức giảm, giảm tối đa, đơn tối thiểu và mở điều kiện", () => {
    render(<VoucherTicket voucher={voucher} onToggleSave={() => {}} />);
    expect(screen.getByText("Giảm 10%")).toBeInTheDocument();
    expect(screen.getByText("Giảm tối đa 50.000đ")).toBeInTheDocument();
    expect(screen.getByText("Đơn tối thiểu 300.000đ")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Điều kiện"));
    expect(screen.getByRole("dialog", { name: "Điều kiện mã CHAOBAN10" })).toBeInTheDocument();
  });
  it("bấm Lưu lại gọi hàm lưu, mã hết lượt thì ẩn nút", () => {
    const onToggleSave = vi.fn();
    const { rerender } = render(<VoucherTicket voucher={voucher} onToggleSave={onToggleSave} />);
    fireEvent.click(screen.getByRole("button", { name: /Lưu lại/ }));
    expect(onToggleSave).toHaveBeenCalledWith(voucher);
    rerender(<VoucherTicket voucher={{ ...voucher, status: "used_up" }} onToggleSave={onToggleSave} />);
    expect(screen.queryByRole("button", { name: /Lưu lại/ })).not.toBeInTheDocument();
    expect(screen.getByText("Đã hết lượt")).toBeInTheDocument();
  });
  it("tính trước số tiền giảm theo giá trị đơn", () => {
    expect(previewDiscount(voucher, 200000)).toBeNull();
    expect(previewDiscount(voucher, 400000)).toBe(40000);
    expect(previewDiscount(voucher, 2000000)).toBe(50000);
  });
});
