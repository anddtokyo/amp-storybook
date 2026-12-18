// 見本の画面。アプリの本物の画面の代わり（ふつうの React と HTML の部品）
import { useEffect, useState } from "react";

declare global {
  interface Window {
    shopify: { toast: { show(message: string): string } };
  }
}

export function SettingsPage() {
  const [threshold, setThreshold] = useState<string>("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => setThreshold(String(s.freeShippingThreshold)));
  }, []);

  const save = async () => {
    setSaving(true);
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ freeShippingThreshold: Number(threshold) }),
    });
    setSaving(false);
    window.shopify.toast.show("保存しました");
  };

  return (
    <main style={{ padding: 32, maxWidth: 560 }}>
      <h1 style={{ fontSize: 20 }}>送料無料の条件</h1>
      <label htmlFor="threshold" style={{ display: "block", marginTop: 16 }}>
        送料無料にする合計金額（円）
      </label>
      <input
        id="threshold"
        inputMode="numeric"
        value={threshold}
        onChange={(e) => setThreshold(e.target.value)}
        style={{ fontSize: 16, padding: 8, marginTop: 4 }}
      />
      <div style={{ marginTop: 16 }}>
        <button type="button" onClick={save} disabled={saving} style={{ fontSize: 15, padding: "8px 16px" }}>
          保存する
        </button>
      </div>
    </main>
  );
}
