// Context danh sách yêu thích tách riêng file để component chỉ cần useWishlist() mà không nạp cả Provider.
import { createContext, useContext } from "react";

export const WishlistContext = createContext(null);
export const useWishlist = () => useContext(WishlistContext);
