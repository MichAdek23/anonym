import { createClient } from "npm:@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    const body = await req.json();
    const { action } = body;

    switch (action) {
      case "check":
        return await handleCheck(supabase, body);
      case "activate":
        return await handleActivate(supabase, body);
      case "activate-by-reference":
        return await handleActivateByReference(supabase, body);
      case "deactivate":
        return await handleDeactivate(supabase, body);
      case "recover":
        return await handleRecover(supabase, body);
      default:
        return jsonResponse({ error: "Invalid action" }, 400);
    }
  } catch (error) {
    console.error("Error in manage-product-key:", error);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});

async function handleCheck(supabase: any, body: any) {
  const { device_id } = body;
  if (!device_id) {
    return jsonResponse({ error: "device_id is required" }, 400);
  }

  const { data, error } = await supabase
    .from("product_keys")
    .select("product_key, activated_at, expires_at")
    .eq("activated_device_id", device_id)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error || !data) {
    return jsonResponse({ active: false });
  }

  return jsonResponse({
    active: true,
    product_key: data.product_key,
    activated_at: data.activated_at,
    expires_at: data.expires_at,
  });
}

async function handleActivate(supabase: any, body: any) {
  const { product_key, device_id } = body;
  if (!product_key || !device_id) {
    return jsonResponse(
      { error: "product_key and device_id are required" },
      400
    );
  }

  const normalized = product_key.replace(/-/g, "").toUpperCase();

  const { data: keyData, error: keyError } = await supabase
    .from("product_keys")
    .select("*")
    .eq("product_key", normalized)
    .maybeSingle();

  if (keyError || !keyData) {
    return jsonResponse({ error: "Invalid product key" }, 404);
  }

  if (new Date(keyData.expires_at) < new Date()) {
    return jsonResponse({ error: "This product key has expired" }, 410);
  }

  if (keyData.activated_device_id && keyData.activated_device_id !== device_id) {
    return jsonResponse(
      {
        error:
          "This key is active on another device. Deactivate it there first, or use the key recovery option.",
      },
      409
    );
  }

  const { error: updateError } = await supabase
    .from("product_keys")
    .update({
      activated_device_id: device_id,
      activated_at: new Date().toISOString(),
    })
    .eq("id", keyData.id);

  if (updateError) {
    return jsonResponse({ error: "Failed to activate key" }, 500);
  }

  return jsonResponse({
    success: true,
    product_key: keyData.product_key,
    activated_at: new Date().toISOString(),
    expires_at: keyData.expires_at,
  });
}

async function handleActivateByReference(supabase: any, body: any) {
  const { payment_reference, device_id } = body;
  if (!payment_reference || !device_id) {
    return jsonResponse(
      { error: "payment_reference and device_id are required" },
      400
    );
  }

  const { data: keyData, error: keyError } = await supabase
    .from("product_keys")
    .select("*")
    .eq("payment_reference", payment_reference)
    .maybeSingle();

  if (keyError || !keyData) {
    return jsonResponse({ error: "No product key found for this payment" }, 404);
  }

  if (new Date(keyData.expires_at) < new Date()) {
    return jsonResponse({ error: "This product key has expired" }, 410);
  }

  const { error: updateError } = await supabase
    .from("product_keys")
    .update({
      activated_device_id: device_id,
      activated_at: new Date().toISOString(),
    })
    .eq("id", keyData.id);

  if (updateError) {
    return jsonResponse({ error: "Failed to activate key" }, 500);
  }

  return jsonResponse({
    success: true,
    product_key: keyData.product_key,
    activated_at: new Date().toISOString(),
    expires_at: keyData.expires_at,
  });
}

async function handleDeactivate(supabase: any, body: any) {
  const { product_key, device_id } = body;
  if (!product_key || !device_id) {
    return jsonResponse(
      { error: "product_key and device_id are required" },
      400
    );
  }

  const normalized = product_key.replace(/-/g, "").toUpperCase();

  const { data: keyData, error: keyError } = await supabase
    .from("product_keys")
    .select("id, activated_device_id")
    .eq("product_key", normalized)
    .maybeSingle();

  if (keyError || !keyData) {
    return jsonResponse({ error: "Invalid product key" }, 404);
  }

  if (keyData.activated_device_id !== device_id) {
    return jsonResponse(
      { error: "This key is not activated on this device" },
      403
    );
  }

  const { error: updateError } = await supabase
    .from("product_keys")
    .update({
      activated_device_id: null,
      activated_at: null,
    })
    .eq("id", keyData.id);

  if (updateError) {
    return jsonResponse({ error: "Failed to deactivate key" }, 500);
  }

  return jsonResponse({ success: true });
}

async function handleRecover(supabase: any, body: any) {
  const { email } = body;
  if (!email) {
    return jsonResponse({ error: "email is required" }, 400);
  }

  const { data: keys, error } = await supabase
    .from("product_keys")
    .select("product_key, expires_at, activated_device_id")
    .eq("email", email.toLowerCase().trim())
    .order("created_at", { ascending: false });

  if (error || !keys || keys.length === 0) {
    return jsonResponse(
      { error: "No product keys found for this email" },
      404
    );
  }

  const maskedKeys = keys.map(
    (k: { product_key: string; expires_at: string; activated_device_id: string | null }) => {
      const key = k.product_key;
      const masked = key.substring(0, 4) + "XXXXXXXX" + key.substring(12);
      return {
        maskedKey: masked,
        fullKey: key,
        expiresAt: k.expires_at,
        isActive: !!k.activated_device_id,
      };
    }
  );

  return jsonResponse({ success: true, keys: maskedKeys });
}
