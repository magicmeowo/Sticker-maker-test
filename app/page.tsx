"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

type Sticker = {
  id: number;
  url: string | null;
  title: string;
};

export default function Home() {
  const [theme, setTheme] = useState("");
  const [loading, setLoading] = useState(false);
  const [stickers, setStickers] = useState<Sticker[]>(
    Array.from({ length: 6 }).map((_, i) => ({
      id: i,
      url: null,
      title: `Sticker ${i + 1}`,
    }))
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const palettes = useMemo(
    () => [
      { bg: "#FDE68A", fg: "#1F2937", accent: "#EF4444" }, // warm
      { bg: "#BFDBFE", fg: "#111827", accent: "#2563EB" }, // blue
      { bg: "#C7D2FE", fg: "#111827", accent: "#7C3AED" }, // indigo
      { bg: "#FBCFE8", fg: "#111827", accent: "#DB2777" }, // pink
      { bg: "#BBF7D0", fg: "#064E3B", accent: "#10B981" }, // green
      { bg: "#FECACA", fg: "#111827", accent: "#DC2626" }, // red
    ],
    []
  );

  useEffect(() => {
    if (!canvasRef.current) {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      canvasRef.current = c;
    }
  }, []);

  const drawSticker = async (text: string, palette: { bg: string; fg: string; accent: string }, variant: number) => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const size = canvas.width;

    // 背景
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, size, size);

    // 装饰形状
    ctx.save();
    ctx.fillStyle = palette.accent;
    const r = 60 + variant * 5;
    ctx.beginPath();
    ctx.arc(100 + variant * 12, 100 + variant * 8, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 边框
    ctx.strokeStyle = palette.fg + "AA";
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, size - 36, size - 36);

    // 主题 Emoji（简单选择）
    const emojis = ["⭐️", "💫", "✨", "🎉", "🔥", "🌈", "💎", "🎨"];
    const emoji = emojis[variant % emojis.length];

    // 标题
    ctx.fillStyle = palette.fg;
    ctx.textAlign = "center";

    // Emoji
    ctx.font = "bold 140px system-ui, Apple Color Emoji, Segoe UI Emoji";
    ctx.fillText(emoji, size / 2, size / 2 - 10);

    // 文本
    const display = text.trim() ? text.trim() : "My Sticker";
    ctx.font = "700 40px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto";
    wrapText(ctx, display, size / 2, size - 110, size - 120, 46);

    // 贴纸小标
    ctx.font = "600 22px ui-sans-serif, system-ui, -apple-system";
    ctx.fillStyle = palette.accent;
    ctx.fillText("#Sticker", size / 2, size - 50);

    return canvas.toDataURL("image/png");
  };

  const handleGenerate = async () => {
    if (!canvasRef.current) return;
    setLoading(true);
    try {
      const urls = await Promise.all(
        palettes.map((p, i) => drawSticker(theme || "Sticker", p, i))
      );
      setStickers((prev) =>
        prev.map((s, idx) => ({ ...s, url: urls[idx] ?? null }))
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (url: string | null, name: string) => {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.png`;
    a.click();
  };

  return (
    <div className="min-h-screen w-full p-6 sm:p-10 flex flex-col items-center gap-8">
      <div className="w-full max-w-3xl">
        <Card className="p-4 sm:p-6">
          <h1 className="text-xl sm:text-2xl font-bold">贴纸生成器</h1>
          <p className="text-sm text-muted-foreground mt-1">
            输入一个主题，生成 6 张可下载的贴纸 PNG。
          </p>
          <Separator className="my-4" />
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              placeholder="例如：Magic Meowo、旅行、可爱猫咪..."
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            />
            <Button onClick={handleGenerate} disabled={loading}>
              {loading ? "生成中…" : "生成 6 张贴纸"}
            </Button>
          </div>
        </Card>
      </div>

      <div className="w-full max-w-5xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {stickers.map((s, i) => (
          <Card key={s.id} className="p-4 flex flex-col items-center gap-3">
            <div className="w-full aspect-square rounded-lg bg-muted/50 flex items-center justify-center overflow-hidden">
              {s.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.url} alt={s.title} className="w-full h-full object-contain" />
              ) : (
                <div className="text-muted-foreground">未生成</div>
              )}
            </div>
            <div className="flex w-full gap-2">
              <Button
                className="flex-1"
                variant="default"
                onClick={() => handleDownload(s.url, `sticker_${i + 1}`)}
                disabled={!s.url}
              >
                下载 PNG
              </Button>
              <Button
                className="flex-1"
                variant="secondary"
                onClick={async () => {
                  // 单独再生指定变体
                  const url = await drawSticker(theme || "Sticker", palettes[i], i);
                  setStickers((prev) =>
                    prev.map((x) => (x.id === s.id ? { ...x, url } : x))
                  );
                }}
              >
                仅重生此图
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// 简单文本换行
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (let n = 0; n < words.length; n++) {
    const testLine = line ? `${line} ${words[n]}` : words[n];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      lines.push(line);
      line = words[n];
    } else {
      line = testLine;
    }
  }
  lines.push(line);
  const startY = y - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, startY + i * lineHeight));
}