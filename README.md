Extension tạo bài học English theo chủ đề bằng Google Gemini API.

## Cách cài đặt
    1. Clone hoặc tải thư mục extension.
    2. Mở Chrome → `chrome://extensions/`
    3. Bật **Developer mode** → **Load unpacked** → chọn thư mục dự án.

## Lấy API Key Gemini
    1. Vào: https://aistudio.google.com
    2. Đăng nhập → **API Keys**
    3. **Create API Key** → copy key
    4. Dán vào file `popup.js`:
    ```js
    const GEMINI_API_KEY = "YOUR_KEY";
    ```

## Sử dụng

* Nhập chủ đề → bấm **Bắt đầu học** để tạo bài học.
* **Ngẫu nhiên** để tạo bài ngẫu nhiên.
* **Tạo bại mới** để xem bài tiếp.