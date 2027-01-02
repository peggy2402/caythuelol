Project: LOL Boosting Platform (LEORANK GG)
Date started: 2026-02-25
Last updated: 2027-01-03 00:35 (GMT+7)

# Master Memory Index

Toàn bộ nhật ký chi tiết đã được tách thành từng file nhỏ trong thư mục [docs/memories/](./memories/) theo chuẩn tên `DDMMYYYY_HHMM_TOPIC.md` (tổng cộng **875** bản ghi từ `2026-02-25` đến nay).

- Kiến trúc & Database Schema tham khảo: [docs/database-schema-legacy.md](./database-schema-legacy.md)

## 30 cập nhật gần nhất

- [03012027_0035_DoanhThuThucThuNetV2VaBoLocTestFinanceV2.md](./memories/03012027_0035_DoanhThuThucThuNetV2VaBoLocTestFinanceV2.md) — Trừ hoàn tiền khỏi Doanh thu thực thu (Net V2) & bộ lọc Production/Test ở `/admin/finance-v2`

- [03012027_0000_LocDungGameDichVuKhiChuyenDonVaQuyenAdmin.md](./memories/03012027_0000_LocDungGameDichVuKhiChuyenDonVaQuyenAdmin.md) — Lọc đúng Booster theo Tựa game & Dịch vụ khi chuyển đơn, loại Booster hiện tại & mở quyền cho Admin

- [02012027_1922_AuthTftAcademyVaNangCapBuilderDragDropTraitAugment.md](./memories/02012027_1922_AuthTftAcademyVaNangCapBuilderDragDropTraitAugment.md) — Bắt buộc đăng nhập cho `/api/tft/academy` & nâng cấp Drag-Drop, lọc Tộc/Hệ làm mờ, Augment Picker Modal trên `/tft/builder`

- [02012027_1832_CongCuLapDoiTftBuilderVaFixNutIconOnly.md](./memories/02012027_1832_CongCuLapDoiTftBuilderVaFixNutIconOnly.md) — Công cụ Lập Đội `/tft/builder` Tiếng Việt & sửa 4 nút icon-only trên `/tft/comps/[slug]`

- [02012027_1808_TrangChiTietTftCompsSlugTiengVietResponsive.md](./memories/02012027_1808_TrangChiTietTftCompsSlugTiengVietResponsive.md) — Trang chi tiết `/tft/comps/[slug]` chuẩn TFTAcademy (bàn cờ 4×7, dịch Tiếng Việt, responsive mọi thiết bị)

- [02012027_1705_TichHopTFTAcademyMua19VaoTftComps.md](./memories/02012027_1705_TichHopTFTAcademyMua19VaoTftComps.md) — Tích hợp TFTAcademy API Mùa 19 (Comps, Items, Augments, Stage Tips) vào `/tft/comps` & `/api/tft/academy`

- [02012027_1348_KhoiPhucFaviconLogoTabTrinhDuyet.md](./memories/02012027_1348_KhoiPhucFaviconLogoTabTrinhDuyet.md) — Khôi phục Favicon / Logo tab trình duyệt (`src/app/icon.png` & `metadata.icons`)

- [02012027_1145_PingBoosterEmailVaTrangThaiRealtimeSanSang.md](./memories/02012027_1145_PingBoosterEmailVaTrangThaiRealtimeSanSang.md) — Ping Booster qua Email trước khi đặt đơn (tối đa 10 lần, 30s/lần) & trạng thái realtime Chưa/Đã sẵn sàng trên mọi game/dịch vụ

- [02012027_1130_GuiEmailVaThongBaoBoosterSauThanhToanVietQR.md](./memories/02012027_1130_GuiEmailVaThongBaoBoosterSauThanhToanVietQR.md) — Khôi phục gửi Email & Thông báo cho Booster và Khách hàng sau khi thanh toán VietQR thành công ở Mô hình B

- [02012027_1122_DongBoLiveBankInfoHoanTienAdminFinanceV2.md](./memories/02012027_1122_DongBoLiveBankInfoHoanTienAdminFinanceV2.md) — Đồng bộ live `profile.bank_info` cho hoàn tiền tại `/admin/finance-v2`, hiển thị STK/Chủ TK kể cả khi thiếu Tên NH & thêm nút Copy STK

- [02012027_1108_KhoiPhucDanhSachBoosterUuTienOnlineVaCanhBao15Phut.md](./memories/02012027_1108_KhoiPhucDanhSachBoosterUuTienOnlineVaCanhBao15Phut.md) — Khôi phục danh sách Booster đầy đủ, ưu tiên sort Online lên đầu & cảnh báo tự chuyển giao 15 phút

- [02012027_1051_BatBuocChonNganHangKhiLuuBankInfoProfile.md](./memories/02012027_1051_BatBuocChonNganHangKhiLuuBankInfoProfile.md) — Bắt buộc chọn Ngân hàng & nhập đủ STK/Chủ TK khi lưu `bank_info` trong `/profile`

- [02012027_1024_HienThiSTKKhachHangTrenAdminUsers.md](./memories/02012027_1024_HienThiSTKKhachHangTrenAdminUsers.md) — Hiển thị thông tin ngân hàng (STK) của Khách hàng trên `/admin/users`

- [02012027_0932_GuiEmailNhacKhachCapNhatSTKHoanTienTuDongDong.md](./memories/02012027_0932_GuiEmailNhacKhachCapNhatSTKHoanTienTuDongDong.md) — Gửi Email nhắc Khách cập nhật STK hoàn tiền & Tự động đồng bộ STK vào `RefundTransaction`
- [02012027_0907_BatBuocNhapSTKNganHangKhiKhachHuyDonDaThanhTo.md](./memories/02012027_0907_BatBuocNhapSTKNganHangKhiKhachHuyDonDaThanhTo.md) — Bắt buộc nhập STK ngân hàng khi Khách hủy đơn đã thanh toán ở Mô hình B
- [02012027_0900_ChuyenSangChuanMoHinhBSang.md](./memories/02012027_0900_ChuyenSangChuanMoHinhBSang.md) — Chuyển `handleExpireOrders()` sang chuẩn Mô hình B (`RefundTransaction` sang `/admin/finance-v2`)
- [02012027_0842_CronTuDongHuyDonQuaHan60PhutChongSpamTaoNhieu.md](./memories/02012027_0842_CronTuDongHuyDonQuaHan60PhutChongSpamTaoNhieu.md) — Cron tự động hủy đơn `PENDING_PAYMENT` quá hạn 60 phút & chống spam tạo nhiều đơn chưa thanh toán
- [02012027_0822_MinhBachThu4060LocBoosterOnlineRealtimeFixMob.md](./memories/02012027_0822_MinhBachThu4060LocBoosterOnlineRealtimeFixMob.md) — Minh bạch thu `NET_WINS` (40% + 60%), Lọc Booster Online Realtime & Fix Mobile UI `/admin/finance-v2`
- [01012027_2158_BoSungBulkActionsAnDangLaiXoaHangLoatTuDongAn.md](./memories/01012027_2158_BoSungBulkActionsAnDangLaiXoaHangLoatTuDongAn.md) — Bổ sung Bulk Actions (Ẩn/Đăng lại/Xóa hàng loạt) & Tự động ẩn tin AI cũ (>90 ngày & ít lượt đọc) cho Blogs
- [01012027_2114_TaoFileKhoiPhuc.md](./memories/01012027_2114_TaoFileKhoiPhuc.md) — Tạo file `public/logo-rank-default.png` & khôi phục `DEFAULT_RANK_LOGO`
- [01012027_2112_SuaLoi400TuNhanDienIconRankKhiGameOCheDo.md](./memories/01012027_2112_SuaLoi400TuNhanDienIconRankKhiGameOCheDo.md) — Sửa lỗi 400 `/logo-rank-default.png` & tự nhận diện icon Rank khi game ở chế độ `DEFAULT`
- [31122026_2338_SuaLoiNhayNutNapRutV1LamRoNhanTren.md](./memories/31122026_2338_SuaLoiNhayNutNapRutV1LamRoNhanTren.md) — Sửa lỗi nháy nút Nạp/Rút V1 & làm rõ nhãn `Số dư ví cũ (Hệ thống V1)` trên `/wallet`
- [31122026_2326_SuaLoiNangCapModalTuChoiAdminChongSpamGuiLaiY.md](./memories/31122026_2326_SuaLoiNangCapModalTuChoiAdminChongSpamGuiLaiY.md) — Sửa lỗi `• ()`, nâng cấp Modal Từ chối Admin & Chống spam gửi lại yêu cầu chi trả Model B
- [31122026_2318_ThongBaoRealtimeBadgeSidebarBannerChoDuyetCho.md](./memories/31122026_2318_ThongBaoRealtimeBadgeSidebarBannerChoDuyetCho.md) — Thông báo Realtime + Badge Sidebar + Banner chờ duyệt cho Yêu cầu chi trả thù lao Model B (`/admin/finance-v2`)
- [31122026_2251_TinhGonUIUXModalLoaiBoScrollLongNhau.md](./memories/31122026_2251_TinhGonUIUXModalLoaiBoScrollLongNhau.md) — Tinh gọn UI/UX modal `Cập nhật trận đấu` (`MatchFormModal.tsx`) loại bỏ scroll lồng nhau
- [31122026_2236_ChuanHoaHienThiBoSungNutCopyIngameTrenTrangCh.md](./memories/31122026_2236_ChuanHoaHienThiBoSungNutCopyIngameTrenTrangCh.md) — Chuẩn hóa hiển thị `INGAME_ONLY` & bổ sung nút Copy Ingame trên trang chi tiết đơn hàng
- [31122026_2232_DonLogBuildO.md](./memories/31122026_2232_DonLogBuildO.md) — Dọn log build `Dynamic server usage` ở `/api/tft/comps`
- [31122026_2133_ToiUuVercelFluidActiveCPUMiddlewareMatcherISR.md](./memories/31122026_2133_ToiUuVercelFluidActiveCPUMiddlewareMatcherISR.md) — Tối ưu Vercel Fluid Active CPU (Middleware matcher, ISR cho SSR công khai, Cache-Control OG & Polling tiết kiệm tài nguyên)
- [31122026_2125_NangCapAPIGoiYBoosterChuyenDonLocTheoDungDich.md](./memories/31122026_2125_NangCapAPIGoiYBoosterChuyenDonLocTheoDungDich.md) — Nâng cấp API gợi ý Booster chuyển đơn (`GET /api/orders/:id/transfer-candidates`) lọc theo đúng Dịch vụ + Sandbox/Production
- [31122026_1956_DongBoHienThiDonKeoRankTren.md](./memories/31122026_1956_DongBoHienThiDonKeoRankTren.md) — Đồng bộ hiển thị đơn Kéo Rank (`BY_RANK_TIER` & `UNIT`) trên `/booster/jobs`
- [31122026_1952_SuaLoiTinhGiaBYRANKTIERChongChuDesktopToiUuMo.md](./memories/31122026_1952_SuaLoiTinhGiaBYRANKTIERChongChuDesktopToiUuMo.md) — Sửa lỗi tính giá BY_RANK_TIER, chồng chữ Desktop & tối ưu Mobile UI trên `/services/lol/keo-rank`
- [31122026_1922_BoSungHinhThucKeoRankTheoRankMucTieuSatThachD.md](./memories/31122026_1922_BoSungHinhThucKeoRankTheoRankMucTieuSatThachD.md) — Bổ sung hình thức Kéo Rank theo Rank mục tiêu (Sắt ➔ Thách Đấu) & Quy định 2 bên cho `/services/lol/keo-rank`
- [31122026_0750_DongBo100FontChuDu7DoDam300900TrenToanBoGiaoD.md](./memories/31122026_0750_DongBo100FontChuDu7DoDam300900TrenToanBoGiaoD.md) — Đồng bộ 100% font chữ `Be Vietnam Pro` (đủ 7 độ đậm 300–900) trên toàn bộ giao diện Mobile (iOS, Android & Web)
- [28122026_1127_CustomNangCapGiaoDienFormNhapMaOTPTrenMobileM.md](./memories/28122026_1127_CustomNangCapGiaoDienFormNhapMaOTPTrenMobileM.md) — Custom nâng cấp giao diện Form nhập mã OTP trên Mobile (Midnight Neon & Glassmorphism)
- [28122026_1107_ChuyenNutMenuLenGocTrenBenTraiKemLeftSlidingS.md](./memories/28122026_1107_ChuyenNutMenuLenGocTrenBenTraiKemLeftSlidingS.md) — Chuyển nút Menu lên góc trên bên trái kèm Left-Sliding Sidebar Drawer trượt mượt 1:1 Web & bỏ nút Menu ở thanh Bottom Bar
- [28122026_1059_DongBo11ThanhChucNangBottomNavigationBar5TabM.md](./memories/28122026_1059_DongBo11ThanhChucNangBottomNavigationBar5TabM.md) — Đồng bộ 1:1 Thanh chức năng Bottom Navigation Bar (5 tab) & Menu Drawer trượt mượt giữa App Mobile và Web Mobile
- [28122026_1035_TinhChinhDatDoKhop100PixelForPixelGiuaTrangTo.md](./memories/28122026_1035_TinhChinhDatDoKhop100PixelForPixelGiuaTrangTo.md) — Tinh chỉnh đạt độ khớp 100% pixel-for-pixel giữa Trang Tổng Quan Web Mobile và App Mobile
- [28122026_0911_DongBo11GiaoDienBienDaoAnimation60120fpsCuaTr.md](./memories/28122026_0911_DongBo11GiaoDienBienDaoAnimation60120fpsCuaTr.md) — Đồng bộ 1:1 giao diện & biên đạo Animation 60–120fps của Trang Tổng Quan Web Mobile (`/dashboard` & `/admin/dashboard`) với App Mobile
- [28122026_0805_BoSungDayDuManHinhDangKyTaiKhoanTrenLeoRankMo.md](./memories/28122026_0805_BoSungDayDuManHinhDangKyTaiKhoanTrenLeoRankMo.md) — Bổ sung đầy đủ màn hình Đăng ký tài khoản (`RegisterScreen`) trên LeoRank Mobile đồng bộ thiết kế Midnight Navy + Neon `#92EEFF` & luồng kích hoạt Email OTP
- [27122026_2147_BoQuaOTPThietBiMoiChoTaiKhoanVanGiuCoCheDaPhi.md](./memories/27122026_2147_BoQuaOTPThietBiMoiChoTaiKhoanVanGiuCoCheDaPhi.md) — Bỏ qua OTP thiết bị mới cho tài khoản `ADMIN` (vẫn giữ cơ chế đá phiên cũ)
- [27122026_2004_CoLapHoanToanDonSandboxVsProductionTrenSanVie.md](./memories/27122026_2004_CoLapHoanToanDonSandboxVsProductionTrenSanVie.md) — Cô lập hoàn toàn đơn Sandbox vs Production trên Sàn việc làm & chuẩn hóa biểu đồ Tỷ lệ Dịch vụ Admin
- [27122026_1725_SuaLoiRenderThuaSoOCotTren.md](./memories/27122026_1725_SuaLoiRenderThuaSoOCotTren.md) — Sửa lỗi render thừa số `0` ở cột `Giá trị (VNĐ)` trên `/admin/orders`
- [27122026_1300_ThoiHanDuyetBaoGiaCronNhacTuDongBaoGiaQuaHanV.md](./memories/27122026_1300_ThoiHanDuyetBaoGiaCronNhacTuDongBaoGiaQuaHanV.md) — Thời hạn duyệt báo giá, Cron nhắc & tự đóng báo giá quá hạn, và nút Thu hồi báo giá cho Booster
