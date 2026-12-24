/** Biểu tượng bàn chân màu cam của PawCare, dùng chung cho mọi khu vực (trang chủ, đăng nhập, nhân viên, quản trị). */
export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M4.5 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm15 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-12.5 5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm10 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM12 21c3.5 0 6-2.5 6-6 0-2-1.5-4-3-5s-3-1-3-1-1.5 0-3 1-3 3-3 5c0 3.5 2.5 6 6 6Z" />
      </svg>
    </span>
  );
}

export default function Brand({ href = '#top', onClick }) {
  return (
    <a className="brand" href={href} onClick={onClick} aria-label="PawCare - Trang chủ">
      <BrandMark />
      <span>Paw<span>Care</span></span>
    </a>
  );
}
