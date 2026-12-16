(() => {
  const cfg = window.APP_CONFIG || {};
  const result = document.getElementById("result");
  const form = document.getElementById("redeem-form");
  const btn = document.getElementById("redeem-btn");
  const params = new URLSearchParams(location.search);
  const slug = params.get("site") || location.pathname.split("/").filter(Boolean).pop();
  const show = (html, error=false) => { result.innerHTML = html; result.classList.remove("hidden"); result.classList.toggle("error", error); };
  if (!cfg.SUPABASE_URL || cfg.SUPABASE_URL.includes("YOUR-PROJECT")) {
    show("网站尚未完成配置，请联系平台管理员。", true); form.querySelector("button").disabled = true; return;
  }
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  if (!slug || slug === "index.html") { show("兑换链接无效，请使用商家提供的专属链接。", true); btn.disabled=true; }
  form.addEventListener("submit", async e => {
    e.preventDefault(); result.classList.add("hidden"); btn.disabled=true; btn.textContent="正在验证…";
    const order_no = document.getElementById("order-no").value.trim();
    const wechat_id = document.getElementById("wechat-id").value.trim();
    try {
      const { data, error } = await sb.functions.invoke("redeem", { body: { site_slug: slug, order_no, wechat_id } });
      if (error) throw error;
      if (!data || !data.ok) throw new Error((data && data.message) || "验证失败，请检查填写信息。");
      show(`<strong>兑换成功</strong><br>请保存以下商品领取信息：<br>百度网盘链接：<a href="${escapeAttr(data.baidu_url)}" target="_blank" rel="noopener noreferrer">点击打开百度网盘</a><br>提取码：<strong>${escapeHtml(data.baidu_code)}</strong><br><span style="color:#667085">本订单已完成兑换，请勿重复提交。</span>`);
      form.reset();
    } catch (err) {
      const msg = (err && err.message) || "暂时无法完成兑换，请稍后重试。";
      show(escapeHtml(msg), true);
    } finally { btn.disabled=false; btn.textContent="立即兑换"; }
  });
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function escapeAttr(s){return escapeHtml(s);}
})();