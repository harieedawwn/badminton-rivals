# Relay (tuỳ chọn)

`Đấu Online` mặc định nối thẳng 2 máy bằng WebRTC (PeerJS), không cần server. Một số mạng 4G chặn kiểu nối thẳng;
khi đó game có thể đi vòng qua relay này (Cloudflare Worker + Durable Object, gói miễn phí).

Chỉ làm một lần:

1. Tạo tài khoản Cloudflare (miễn phí), rồi trong thư mục `worker/` chạy:
   ```bash
   npx wrangler login
   ```
   ```bash
   npx wrangler deploy
   ```
2. Wrangler in ra địa chỉ dạng `https://badminton-rivals-relay.<tên>.workers.dev`.
3. Mở `src/net/config.js`, đặt `RELAY_URL = 'wss://badminton-rivals-relay.<tên>.workers.dev'`, commit và deploy lại game.

Để trống `RELAY_URL` thì game chỉ dùng WebRTC.
