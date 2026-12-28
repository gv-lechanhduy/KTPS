# Kế toán PS 1.0.0

Phần mềm kế toán cho công ty nhỏ, siêu nhỏ và hộ kinh doanh, gói trong một file `KeToanPS.html`. Mở bằng trình duyệt là dùng, không cài đặt, không cần mạng, dữ liệu nằm trên máy của bạn.

## Dùng ngay

1. Chép `KeToanPS.html` vào một thư mục cố định, mở bằng Chrome, Edge hoặc Cốc Cốc bản mới.
2. Mở **Khai báo ban đầu** và làm lần lượt chín bước: công ty, thuế và chế độ kế toán (Thông tư 99, 133, 58 hoặc 152), chủ sở hữu và người ký, ngân hàng, nhân sự, khách và nhà cung cấp, hàng và tài sản, số dư đầu kỳ, soát lại. Có sẵn bảng Excel hoặc Sổ PS thì dán vào, phần mềm tự nhận. Khai trước rồi dán sổ, hay dán sổ trước rồi khai, đều được: chỗ trùng được lọc, chỗ lệch thì hỏi giữ bên nào.
3. Kéo file sổ phụ ngân hàng, bảng hóa đơn thả vào màn hình (Excel .xlsx và .xls, PDF có chữ, CSV), hoặc dán bảng từ Excel. Sổ phụ được kiểm bằng số dư; đọc chưa đúng thì chọn lại cấu trúc hoặc chỉ từng cột. Phần mềm đề xuất định khoản, bạn xem lại rồi ghi.
4. Quán ăn, cửa hàng, chuỗi: đưa bảng kê hóa đơn của máy tính tiền vào **Bán lẻ, máy tính tiền**, phần mềm ghi gộp theo ngày. Khai **Định mức, giá thành** để xuất kho nguyên liệu và tính giá thành từng sản phẩm.
5. Có chi nhánh, văn phòng đại diện, cửa hàng, nhà xưởng, kho hay công trình thì khai ở **Địa điểm, chi nhánh**. Phần mềm cho biết nơi nào khai chung, khai riêng, chia thuế.
6. **Kiểm tra dữ liệu** và **Đối chiếu số liệu** chỉ thẳng dòng sai ngay dưới mỗi lỗi, sửa tại chỗ hoặc mở đúng dòng đó ở Sổ PS.
7. Cuối tháng mở **Chốt tháng** và làm lần lượt sáu bước.
8. Có xuất khẩu, dự án đầu tư hoặc công ty mẹ, công ty con thì xem thêm **Hoàn thuế GTGT** và **Giao dịch liên kết** ở nhóm Khai và nộp thuế.
9. In hoặc tải PDF, Excel ở **In sổ, nộp hồ sơ**. Phiếu nhỏ in được khổ A5.

Muốn xem thử trước: **Công ty và hệ thống → Khóa sổ, sao lưu → Nạp dữ liệu mẫu**.

## Giữ dữ liệu

Dữ liệu lưu trong trình duyệt của máy đang dùng. Xóa dữ liệu trình duyệt hoặc đổi máy mà chưa sao lưu thì mất.

- **Tải về máy** (góc trái, dưới cùng): một file HTML gồm cả phần mềm và dữ liệu.
- **Xuất dữ liệu (.json)** ở Công ty và hệ thống: chỉ dữ liệu, nhỏ gọn.
- **Nhập lại**: đọc một trong hai file trên. Dữ liệu tạo từ các bản thử trước 1.0.0 vẫn nhập được.
- Đổi sang file phần mềm mới trên cùng máy, cùng trình duyệt thì dữ liệu còn nguyên. Vẫn nên tải về một bản trước khi đổi.
- Trên Chrome, Edge có thể chọn một thư mục để phần mềm tự lưu và giữ 14 bản sao gần nhất.

## Sổ lớn đến đâu

Đã thử 60.000 dòng sổ một năm và 62.000 hóa đơn máy tính tiền một tháng trên máy hai nhân. Bán lẻ nên đưa vào bằng bảng kê để ghi gộp, đừng chép từng hóa đơn vào Sổ PS. Dữ liệu nằm trên một máy, một người ghi tại một thời điểm; nhiều kế toán cùng nhập thì cần phần mềm có máy chủ.

## Trước khi nộp cơ quan thuế

Mức thuế, bảo hiểm, lương tối thiểu trong phần mềm được đối chiếu ngày 22/12/2026. Việc phần mềm chưa tự làm được liệt kê ở **Công ty và hệ thống → Cập nhật pháp lý** và **Về phần mềm**. Kế toán trưởng đối chiếu văn bản gốc trước khi nộp.

## Mã nguồn

`KeToanPS.html` là file ghép ra, không sửa tay. Cần Python 3.10, Node.js 18, và Google Chrome để chạy kiểm thử.

```
npm install              # một lần
npm run ghep             # ghép src/ thành KeToanPS.html
npm run kiem-ma          # tìm hàm bị ghi đè, biến thừa, CSS trùng, nút trỏ sai
npm run kiem-thu         # chạy mọi bộ kiểm thử (pip install playwright openpyxl reportlab)
npm run dinh-dang        # xuống dòng, thụt lề theo một kiểu
python3 dong_goi.py --doc   # bản còn lời chú để gỡ lỗi
```

| Thư mục | Chứa gì |
| --- | --- |
| `src/` | Mã nguồn. File đánh số là thứ tự ghép; `NN-man-*.js` là màn hình, còn lại là phần tính, mẫu biểu, dữ liệu |
| `src/phong-chu/` | Phông Tinos đã rút gọn để tạo PDF, tạo lại bằng `cong-cu/rut_phong.py` |
| `tests/` | Bộ kiểm thử chạy trên trình duyệt thật |
| `cong-cu/` | Công cụ khi phát triển |
| `mau-thu/` | File Excel mẫu để thử nhập sổ phụ, hóa đơn |

Phiên bản khai một chỗ ở `package.json`, khi ghép tự điền vào phần mềm và file sao lưu.

Bổ sung hàm của phần khác thì dùng điểm nối có sẵn, không gán đè: `KT.lop(hàm).boc((tiếp, ...) => …)` để bọc thêm, `KT.soat` để thêm phép soát lỗi, `KT.sauDoi` khi dữ liệu đổi, `UI.truocVe` và `UI.sauVe` quanh lúc vẽ trang, `UI.locIn` cho bản in, `UI.nguonMau` cho dữ liệu điền mẫu giấy tờ, `UI.henMo` để quay về thì mở lại cửa sổ đang xem, `route.tuDau` khi mở màn từ menu. `KT.nho(hàm)` nhớ kết quả đến khi dữ liệu đổi.

Mọi bản in đi qua `KT.dan.trang(html)` (phần 84), nên xem trước, in, HTML và PDF giống nhau. Mẫu mới chỉ cần bọc nội dung bằng lớp `in-phieu` (phiếu nhỏ, có khổ A5), `in-vb` (văn bản theo Nghị định 30/2020/NĐ-CP) hoặc `in-bang`.

Số ở cuối tên nút, lớp CSS (ví dụ `kc39`, `bar40`) chỉ để tên của các nhóm màn hình không trùng nhau; đuôi của mỗi phần ghi ở dòng đầu file.

## Giấy phép

© 2026 ciro4c, ciro4c@gmail.com. [PolyForm Noncommercial 1.0.0](LICENSE): được dùng, sửa, chia sẻ cho mục đích phi thương mại; dùng cho mục đích thương mại thì liên hệ tác giả. Thành phần của bên thứ ba: [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).
