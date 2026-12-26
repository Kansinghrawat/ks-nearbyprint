import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";

const reply = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });

const getEnv = (name) => Netlify.env.get(name);

function sign(value, secret) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function equalHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export default async function handler(request) {
  if (request.method === "GET") {
    return reply({ ok: true, service: "KS NearbyPrint payment API" });
  }
  if (request.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  const keyId = getEnv("RAZORPAY_KEY_ID");
  const keySecret = getEnv("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) {
    return reply({ error: "Payment gateway setup is pending." }, 503);
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return reply({ error: "Invalid request body." }, 400);
  }

  if (input.action === "create") {
    const orderResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
        "content-type": "application/json",
      },
      body: JSON.stringify({
        amount: 100,
        currency: "INR",
        receipt: "ksnp_" + randomUUID().replaceAll("-", "").slice(0, 20),
        notes: { service: "KS NearbyPrint", session_minutes: "30" },
      }),
    });

    const order = await orderResponse.json();
    if (!orderResponse.ok) {
      return reply({ error: order.error?.description || "Unable to create payment order." }, 502);
    }

    return reply({
      keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      name: "KS NearbyPrint",
      description: "30-minute print session",
    });
  }

  if (input.action === "verify") {
    const { orderId, paymentId, signature } = input;
    if (![orderId, paymentId, signature].every(value => typeof value === "string" && value.length > 0)) {
      return reply({ error: "Payment verification details are incomplete." }, 400);
    }

    const expectedSignature = sign(`${orderId}|${paymentId}`, keySecret);
    if (!equalHex(expectedSignature, signature)) {
      return reply({ error: "Payment signature verification failed." }, 400);
    }

    const paymentResponse = await fetch(
      "https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId),
      {
        headers: {
          authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
        },
      }
    );
    const payment = await paymentResponse.json();

    if (!paymentResponse.ok ||
        payment.order_id !== orderId ||
        payment.amount !== 100 ||
        payment.currency !== "INR" ||
        payment.status !== "captured") {
      return reply({ error: "Razorpay has not confirmed a captured ₹1 payment." }, 402);
    }

    const issuedAt = Math.floor(Date.now() / 1000);
    const expiresAt = issuedAt + 30 * 60;
    const payload = Buffer.from(JSON.stringify({
      orderId,
      paymentId,
      issuedAt,
      expiresAt,
    })).toString("base64url");

    const token = payload + "." + sign(payload, keySecret);

    return reply({
      ok: true,
      token,
      durationMinutes: 30,
      expiresAt: new Date(expiresAt * 1000).toISOString(),
    });
  }

  return reply({ error: "Unknown action." }, 400);
}
