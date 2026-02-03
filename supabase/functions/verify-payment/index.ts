import { createClient } from "npm:@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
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
        {
          headers: {
            Authorization: `Bearer ${paystackSecretKey}`,
          },
        }
      );

      const verifyData = await verifyResponse.json();

      if (verifyData.status && verifyData.data.status === "success") {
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

        return new Response(
          `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Payment Successful</title>
              <style>
                body {
                  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                  background: #0a0a0a;
                  color: #fff;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  min-height: 100vh;
                  margin: 0;
                  padding: 20px;
                }
                .container {
                  text-align: center;
                  max-width: 400px;
                }
                .success-icon {
                  width: 80px;
                  height: 80px;
                  background: #4CAF50;
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  margin: 0 auto 24px;
                  font-size: 48px;
                }
                h1 {
                  color: #4CAF50;
                  margin-bottom: 16px;
                }
                p {
                  color: #888;
                  line-height: 1.6;
                  margin-bottom: 24px;
                }
                .button {
                  background: #4CAF50;
                  color: #fff;
                  padding: 16px 32px;
                  border-radius: 8px;
                  text-decoration: none;
                  display: inline-block;
                  font-weight: 600;
                }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="success-icon">✓</div>
                <h1>Payment Successful!</h1>
                <p>Your Premium subscription has been activated. You can now enjoy ad-free messaging!</p>
                <p>You can close this window and return to the app.</p>
              </div>
            </body>
          </html>
          `,
          {
            status: 200,
            headers: {
              ...corsHeaders,
              "Content-Type": "text/html",
            },
          }
        );
      } else {
        return new Response(
          `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Payment Failed</title>
              <style>
                body {
                  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                  background: #0a0a0a;
                  color: #fff;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  min-height: 100vh;
                  margin: 0;
                  padding: 20px;
                }
                .container {
                  text-align: center;
                  max-width: 400px;
                }
                .error-icon {
                  width: 80px;
                  height: 80px;
                  background: #f44336;
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  margin: 0 auto 24px;
                  font-size: 48px;
                }
                h1 {
                  color: #f44336;
                  margin-bottom: 16px;
                }
                p {
                  color: #888;
                  line-height: 1.6;
                  margin-bottom: 24px;
                }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="error-icon">✕</div>
                <h1>Payment Failed</h1>
                <p>Your payment could not be processed. Please try again.</p>
                <p>You can close this window and return to the app.</p>
              </div>
            </body>
          </html>
          `,
          {
            status: 400,
            headers: {
              ...corsHeaders,
              "Content-Type": "text/html",
            },
          }
        );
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
      const crypto = await import("node:crypto");
      const hash = crypto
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
        const { reference, status, amount } = event.data;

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
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              }
            );
          }

          return new Response(
            JSON.stringify({ success: true, message: "Subscription activated" }),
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
