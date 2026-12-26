# KS NearbyPrint — backend starter

This package adds the first secure payment API for the KS NearbyPrint project.

## What this adds
- Creates a Razorpay order for exactly ₹1.
- Verifies Razorpay's checkout signature on the server.
- Confirms the payment is captured, for ₹1 INR, and belongs to the order.
- Issues a signed 30-minute session token after successful verification.

## Important
This is the payment/session foundation only. It does NOT yet implement QR pairing, file transfer, a computer receiver, or automatic printer control. Those are separate next steps.

## Deploy
1. Upload `netlify.toml` and the complete `netlify/` folder to the root of the GitHub repository.
2. Connect the repository to a Netlify site and deploy.
3. In Netlify site settings, add these environment variables with Functions/runtime scope:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
4. Redeploy after adding the variables.

Never put the Razorpay Key Secret in `index.html`, GitHub, screenshots, or chat.

## API
- `GET /.netlify/functions/session` — health check.
- `POST /.netlify/functions/session` with `{"action":"create"}` — creates a ₹1 order.
- `POST /.netlify/functions/session` with `{"action":"verify","orderId":"...","paymentId":"...","signature":"..."}` — verifies captured payment and returns a 30-minute signed token.

The frontend must use Razorpay Checkout with the returned `keyId`, `orderId`, `amount`, and `currency`, then send the checkout response to the verify endpoint. Never activate a session based only on a client-side success message.
