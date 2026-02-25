import { createClient } from "npm:@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface PaystackWebhookEvent {
  event: string;
  data: {
    reference: string;
    status: string;
    amount: number;
    customer: {
      email: string;
    };
    paid_at: string;
  };
}

const KEY_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateProductKey(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let key = "";
  for (let i = 0; i < 16; i++) {
    key += KEY_CHARS[bytes[i] % KEY_CHARS.length];
  }
  return key;
}

function formatKey(key: string): string {
  return `${key.slice(0, 4)}-${key.slice(4, 8)}-${key.slice(8, 12)}-${key.slice(12, 16)}`;
}

async function createProductKey(
  supabase: any,
  paymentReference: string,
  email: string
): Promise<string | null> {
  const { data: existing } = await supabase
    .from("product_keys")
    .select("product_key")
    .eq("payment_reference", paymentReference)
    .maybeSingle();

  if (existing) return existing.product_key;

  const productKey = generateProductKey();
  const expiresAt = new Date();
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);

  const { error } = await supabase.from("product_keys").insert({
    product_key: productKey,
    payment_reference: paymentReference,
    email: email.toLowerCase().trim(),
    expires_at: expiresAt.toISOString(),
  });

  if (error) {
    console.error("Error creating product key:", error);
    return null;
  }

  return productKey;
}

function successHtml(productKey: string): string {
  const formatted = formatKey(productKey);
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Payment Successful</title>
    <style>
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #0a0a0a; color: #fff; display: flex;
        align-items: center; justify-content: center;
        min-height: 100vh; margin: 0; padding: 20px;
      }
      .container { text-align: center; max-width: 420px; }
      .success-icon {
        width: 80px; height: 80px; background: #4CAF50;
        border-radius: 50%; display: flex; align-items: center;
        justify-content: center; margin: 0 auto 24px; font-size: 48px;
      }
      h1 { color: #4CAF50; margin-bottom: 16px; }
      p { color: #888; line-height: 1.6; margin-bottom: 16px; }
      .key-box {
        background: #1a1a1a; border: 2px solid #4CAF50;
        border-radius: 12px; padding: 20px; margin: 24px 0;
      }
      .key-label {
        color: #888; font-size: 12px; text-transform: uppercase;
        letter-spacing: 1px; margin-bottom: 8px;
      }
      .key-value {
        color: #4CAF50; font-size: 24px; font-weight: bold;
        letter-spacing: 3px; font-family: monospace;
        user-select: all; cursor: pointer;
      }
      .warning {
        color: #FFD700; font-size: 13px; line-height: 1.5;
        background: rgba(255,215,0,0.1); padding: 12px;
        border-radius: 8px; margin-top: 16px;
      }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="success-icon">&#10003;</div>
      <h1>Payment Successful!</h1>
      <p>Your product key has been generated. Save it somewhere safe!</p>
      <div class="key-box">
        <div class="key-label">Your Product Key</div>
        <div class="key-value">${formatted}</div>
      </div>
      <div class="warning">
        This key is valid for 1 year and can be active on one device at a time.
        A copy has also been sent to your email. You can close this window and return to the app.
      </div>
    </div>
  </body>
</html>`;
}

function failureHtml(): string {
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Payment Failed</title>
    <style>
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #0a0a0a; color: #fff; display: flex;
        align-items: center; justify-content: center;
        min-height: 100vh; margin: 0; padding: 20px;
      }
      .container { text-align: center; max-width: 400px; }
      .error-icon {
        width: 80px; height: 80px; background: #f44336;
        border-radius: 50%; display: flex; align-items: center;
        justify-content: center; margin: 0 auto 24px; font-size: 48px;
      }
      h1 { color: #f44336; margin-bottom: 16px; }
      p { color: #888; line-height: 1.6; margin-bottom: 24px; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="error-icon">&#10005;</div>
      <h1>Payment Failed</h1>
      <p>Your payment could not be processed. Please try again.</p>
      <p>You can close this window and return to the app.</p>
    </div>
  </body>
</html>`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const paystackSecretKey = Deno.env.get("PAYSTACK_SECRET_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (req.method === "GET") {
      const url = new URL(req.url);
      const reference = url.searchParams.get("reference");

      if (!reference) {
        return new Response(
          JSON.stringify({ error: "Reference parameter is required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const verifyResponse = await fetch(
        `https://api.paystack.co/transaction/verify/${reference}`,
        { headers: { Authorization: `Bearer ${paystackSecretKey}` } }
      );

      const verifyData = await verifyResponse.json();

      if (verifyData.status && verifyData.data.status === "success") {
        const customerEmail = verifyData.data.customer?.email || "";

        const { error: updateError } = await supabase
          .from("premium_subscriptions")
          .update({
            status: "success",
            verified_at: new Date().toISOString(),
            metadata: verifyData.data,
          })
          .eq("payment_reference", reference);

        if (updateError) {
          console.error("Error updating subscription:", updateError);
        }

        const productKey = await createProductKey(
          supabase,
          reference,
          customerEmail
        );

        return new Response(successHtml(productKey || "ERRORCONTACTSUPP"), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "text/html" },
        });
      } else {
        return new Response(failureHtml(), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "text/html" },
        });
      }
    }

    if (req.method === "POST") {
      const signature = req.headers.get("x-paystack-signature");

      if (!signature) {
        return new Response(
          JSON.stringify({ error: "Missing signature" }),
          {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const body = await req.text();
      const nodeCrypto = await import("node:crypto");
      const hash = nodeCrypto
        .createHmac("sha512", paystackSecretKey)
        .update(body)
        .digest("hex");

      if (hash !== signature) {
        return new Response(
          JSON.stringify({ error: "Invalid signature" }),
          {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const event: PaystackWebhookEvent = JSON.parse(body);

      if (event.event === "charge.success") {
        const { reference, status } = event.data;
        const customerEmail = event.data.customer?.email || "";

        if (status === "success") {
          const { error: updateError } = await supabase
            .from("premium_subscriptions")
            .update({
              status: "success",
              verified_at: new Date().toISOString(),
              metadata: event.data,
            })
            .eq("payment_reference", reference);

          if (updateError) {
            console.error("Error updating subscription:", updateError);
            return new Response(
              JSON.stringify({ error: "Database update failed" }),
              {
                status: 500,
                headers: {
                  ...corsHeaders,
                  "Content-Type": "application/json",
                },
              }
            );
          }

          await createProductKey(supabase, reference, customerEmail);

          return new Response(
            JSON.stringify({
              success: true,
              message: "Subscription activated and product key generated",
            }),
            {
              status: 200,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
          );
        }
      }

      return new Response(
        JSON.stringify({ success: true, message: "Webhook received" }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error processing webhook:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
