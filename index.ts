import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, message: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const site_slug = String(body.site_slug || "").trim().toLowerCase();
    const order_no = String(body.order_no || "").trim();
    const wechat_id = String(body.wechat_id || "").trim();

    if (!site_slug || !order_no || !wechat_id || order_no.length > 120 || wechat_id.length > 120) {
      return json({ ok: false, message: "请完整填写订单编号和微信号。" }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL")!;
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await supabase.rpc("redeem_order", {
      p_slug: site_slug,
      p_order_no: order_no,
      p_wechat_id: wechat_id,
    });
    if (error) throw error;
    return json(data, data?.ok ? 200 : 400);
  } catch (_error) {
    return json({ ok: false, message: "系统暂时无法处理，请稍后重试。" }, 500);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}