import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import HomePage from "../pages/HomePage";

// Trang chủ hiện dùng layout hm và nạp Product từ API. Test cũ còn mock
// HomeContentVi/IntersectionObserver của giao diện đã thay nên không kiểm tra mã thật.
vi.mock("../utils/homeProductLoader.mjs", () => ({ fetchHomeProducts: async () => ({ products: [{ _id: "p1", slug: "test-product", name: "Sản phẩm từ API", brand: "Test", images: [], catalogPrice: 100000, catalogSalePrice: 100000, inStock: true }], source: "featured" }) }));
vi.mock("../api/axiosClient", () => ({ default: { get: async () => ({ data: { data: { brands: [], products: [] } } }) }, apiErrorMessage: (_error, fallback) => fallback }));

describe("home catalog loading", () => {
  it("replaces loading state with a real API product", async () => {
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(await screen.findByRole("link", { name: "Sản phẩm từ API" })).toHaveAttribute("href", "/products/test-product");
    expect(screen.queryByText("Chưa có sản phẩm được công khai trên gian hàng")).not.toBeInTheDocument();
  });
});
