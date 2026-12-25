import type { EndingResult, GameState } from '../types.ts';

export interface SeasonPosterParams {
  state: GameState;
  ending: EndingResult;
  snapshotDataUrl: string | null;
  bestTime: number;
  awards: string[];
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}...`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}...`;
}

function drawVectorCarFallback(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: GameState,
): void {
  const cx = x + w * 0.5;
  const cy = y + h * 0.56;
  const scale = Math.min(w / 520, h / 240);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Blueprint alignment centerline & wheel datum lines
  ctx.strokeStyle = 'rgba(244, 232, 198, 0.36)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(-235, 36);
  ctx.lineTo(235, 36);
  ctx.moveTo(-140, -76);
  ctx.lineTo(-140, 72);
  ctx.moveTo(148, -76);
  ctx.lineTo(148, 72);
  ctx.stroke();
  ctx.setLineDash([]);

  // CO2 rear housing
  ctx.fillStyle = '#94A3B8';
  ctx.strokeStyle = '#16324F';
  ctx.lineWidth = 2.5;
  ctx.fillRect(-205, -24, 34, 26);
  ctx.strokeRect(-205, -24, 34, 26);

  // Rear wing
  ctx.fillStyle = state.livery.primaryColor;
  ctx.beginPath();
  ctx.moveTo(-184, -18);
  ctx.lineTo(-194, -72);
  ctx.lineTo(-146, -72);
  ctx.lineTo(-152, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = state.livery.accentColor;
  ctx.fillRect(-196, -76, 52, 10);
  ctx.strokeRect(-196, -76, 52, 10);

  // Main monocoque & teardrop sidepod silhouette
  ctx.fillStyle = state.livery.primaryColor;
  ctx.beginPath();
  ctx.moveTo(-182, 22);
  ctx.lineTo(-176, -30);
  ctx.quadraticCurveTo(-110, -48, -42, -32);
  ctx.quadraticCurveTo(32, -10, 128, -4);
  ctx.lineTo(205, 10);
  ctx.lineTo(212, 26);
  ctx.lineTo(-182, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Accent livery stripe / chevron
  ctx.fillStyle = state.livery.accentColor;
  ctx.beginPath();
  ctx.moveTo(-162, 6);
  ctx.quadraticCurveTo(-45, -14, 175, 14);
  ctx.lineTo(175, 22);
  ctx.lineTo(-162, 18);
  ctx.closePath();
  ctx.fill();

  // Canopy & Halo
  ctx.strokeStyle = '#16324F';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-58, -32);
  ctx.quadraticCurveTo(-18, -64, 24, -22);
  ctx.stroke();

  ctx.fillStyle = state.livery.accentColor;
  ctx.beginPath();
  ctx.ellipse(-18, -34, 16, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();

  // Swept front wing
  ctx.fillStyle = state.livery.accentColor;
  ctx.beginPath();
  ctx.moveTo(148, 14);
  ctx.lineTo(216, 8);
  ctx.lineTo(222, 26);
  ctx.lineTo(142, 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wheels
  for (const wx of [-140, 148]) {
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(wx, 24, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0F172A';
    ctx.stroke();

    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.arc(wx, 24, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = state.livery.accentColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#16324F';
    ctx.beginPath();
    ctx.arc(wx, 24, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Racing number roundel
  ctx.fillStyle = '#FFFDF8';
  ctx.strokeStyle = '#16324F';
  ctx.lineWidth = 2;
  ctx.fillRect(-108, -24, 38, 24);
  ctx.strokeRect(-108, -24, 38, 24);
  ctx.fillStyle = '#16324F';
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.livery.racingNumber || '11', -89, -11);

  ctx.restore();
}

export async function exportSeasonPosterPng(params: SeasonPosterParams): Promise<void> {
  if (typeof document === 'undefined') return;

  const { state, ending, snapshotDataUrl, bestTime, awards } = params;
  const W = 1200;
  const H = 675;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const fontSans = '"Noto Sans TC", "PingFang HK", "Microsoft JhengHei", system-ui, sans-serif';
  const fontMono = '"JetBrains Mono", "Consolas", monospace';

  // 1. Warm Workshop Parchment desk + inner sheet
  ctx.fillStyle = '#F4EDE2';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(24, 20, W - 48, H - 40);
  ctx.strokeStyle = '#16324F';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 20, W - 48, H - 40);

  ctx.strokeStyle = '#C8A45D';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(32, 28, W - 64, H - 56);

  // 2. Deep Engineering Blue Header Band
  ctx.fillStyle = '#16324F';
  ctx.fillRect(24, 20, W - 48, 92);
  ctx.fillStyle = '#C8A45D';
  ctx.fillRect(24, 108, W - 48, 4);

  const stageLabel = state.worldResult ? '世界總決賽' : '港澳區賽';

  ctx.fillStyle = '#C8A45D';
  ctx.font = `700 13px ${fontSans}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    `STEM RACING 模擬人生 · 賽季工程戰報海報 · ${stageLabel}`,
    48,
    46,
  );

  ctx.fillStyle = '#FFFDF8';
  ctx.font = `900 28px ${fontSans}`;
  ctx.fillText(truncateText(ctx, state.teamName, 620), 48, 80);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `700 15px ${fontSans}`;
  ctx.fillText(
    truncateText(ctx, `${ending.badge}｜${ending.title}`, 680),
    48,
    101,
  );

  // Right header badge box (Car Version + Racing Number)
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(W - 246, 36, 198, 56);
  ctx.strokeStyle = '#C8A45D';
  ctx.lineWidth = 2;
  ctx.strokeRect(W - 246, 36, 198, 56);

  ctx.fillStyle = '#16324F';
  ctx.font = `900 20px ${fontMono}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    `${state.carVersion}  #${state.livery.racingNumber || '11'}`,
    W - 147,
    63,
  );
  ctx.fillStyle = '#57483D';
  ctx.font = `700 12px ${fontSans}`;
  ctx.fillText(`第 ${state.week} 週結算`, W - 147, 83);

  // 3. Framed Cutting-Mat Backdrop & 3D Snapshot (or crisp vector fallback)
  const matX = 48;
  const matY = 132;
  const matW = 660;
  const matH = 356;

  ctx.fillStyle = '#2D6A5B';
  ctx.fillRect(matX, matY, matW, matH);

  // Subtle cutting-mat millimeter grid
  ctx.strokeStyle = 'rgba(235, 245, 238, 0.14)';
  ctx.lineWidth = 1;
  for (let gx = matX + 24; gx < matX + matW; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, matY);
    ctx.lineTo(gx, matY + matH);
    ctx.stroke();
  }
  for (let gy = matY + 24; gy < matY + matH; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(matX, gy);
    ctx.lineTo(matX + matW, gy);
    ctx.stroke();
  }

  const snapshotImg = snapshotDataUrl ? await loadImage(snapshotDataUrl) : null;
  if (snapshotImg && snapshotImg.width > 0 && snapshotImg.height > 0) {
    const pad = 12;
    const drawAreaW = matW - pad * 2;
    const drawAreaH = matH - pad * 2;
    const ratio = Math.min(drawAreaW / snapshotImg.width, drawAreaH / snapshotImg.height);
    const dw = snapshotImg.width * ratio;
    const dh = snapshotImg.height * ratio;
    const dx = matX + (matW - dw) * 0.5;
    const dy = matY + (matH - dh) * 0.5;
    ctx.drawImage(snapshotImg, dx, dy, dw, dh);
  } else {
    drawVectorCarFallback(ctx, matX, matY, matW, matH, state);
  }

  ctx.strokeStyle = '#16324F';
  ctx.lineWidth = 3;
  ctx.strokeRect(matX, matY, matW, matH);

  // Corner spec tag on cutting mat
  ctx.fillStyle = '#16324F';
  ctx.fillRect(matX + 12, matY + matH - 36, 260, 24);
  ctx.fillStyle = '#FFFDF8';
  ctx.font = `700 12px ${fontMono}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    `SPEC ${state.carVersion} · ${state.carWeight.toFixed(1)}g · #${state.livery.racingNumber || '11'}`,
    matX + 20,
    matY + matH - 20,
  );

  // 4. Right Telemetry Panel: Best 20m Time, 4-Stat Summary, Awards
  const rx = 728;
  const rw = 424;

  // Best 20m time card
  ctx.fillStyle = '#FBF6EC';
  ctx.fillRect(rx, 132, rw, 84);
  ctx.strokeStyle = '#16324F';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx, 132, rw, 84);

  const timeText = bestTime > 0 && bestTime < 90 ? `${bestTime.toFixed(3)}s` : '--.--s';
  ctx.fillStyle = '#57483D';
  ctx.font = `800 12px ${fontSans}`;
  ctx.fillText('20m 最佳計時成績', rx + 16, 155);

  ctx.fillStyle = '#16324F';
  ctx.font = `900 34px ${fontMono}`;
  ctx.fillText(timeText, rx + 16, 198);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#57483D';
  ctx.font = `700 12px ${fontSans}`;
  ctx.fillText(`結算經費 HK$${state.budget.toLocaleString()}`, rx + rw - 16, 160);
  ctx.fillStyle = '#2D6A5B';
  ctx.font = `800 14px ${fontMono}`;
  ctx.fillText(`車重 ${state.carWeight.toFixed(1)}g`, rx + rw - 16, 192);
  ctx.textAlign = 'left';

  // 4-Stat Telemetry Summary Grid
  const docsComposite = Math.round((state.stats.portfolio + state.stats.presentation) / 2);
  const telemetryItems = [
    { label: '氣動設計 AERO', val: state.stats.aero, color: '#0284C7' },
    { label: '製造工藝 MFG', val: state.stats.mfg, color: '#D97706' },
    { label: '合規品控 QA', val: state.stats.compliance, color: '#2D6A5B' },
    { label: '檔案簡報 DOCS', val: docsComposite, color: '#16324F' },
  ];

  const cardW = 206;
  const cardH = 64;
  telemetryItems.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = rx + col * (cardW + 12);
    const ty = 228 + row * (cardH + 10);

    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(tx, ty, cardW, cardH);
    ctx.strokeStyle = '#16324F';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tx, ty, cardW, cardH);

    ctx.fillStyle = '#57483D';
    ctx.font = `800 11.5px ${fontSans}`;
    ctx.fillText(item.label, tx + 10, ty + 20);

    ctx.fillStyle = '#16324F';
    ctx.font = `900 19px ${fontMono}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${item.val}`, tx + cardW - 10, ty + 22);
    ctx.textAlign = 'left';

    // Progress bar
    ctx.fillStyle = '#EDE4D6';
    ctx.fillRect(tx + 10, ty + 42, cardW - 20, 8);
    const pct = Math.max(0.04, Math.min(1, item.val / 100));
    ctx.fillStyle = item.color;
    ctx.fillRect(tx + 10, ty + 42, (cardW - 20) * pct, 8);
  });

  // Awards list box
  ctx.fillStyle = '#FBF6EC';
  ctx.fillRect(rx, 376, rw, 112);
  ctx.strokeStyle = '#C8A45D';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx, 376, rw, 112);

  ctx.fillStyle = '#16324F';
  ctx.font = `800 13px ${fontSans}`;
  ctx.fillText('賽季獎項與技術認證', rx + 14, 398);

  const displayAwards =
    awards.length > 0 ? awards.slice(0, 4) : ['圓滿完成本賽季工程推演與發射任務'];
  ctx.fillStyle = '#2A211B';
  ctx.font = `700 12.5px ${fontSans}`;
  displayAwards.forEach((aw, i) => {
    ctx.fillText(truncateText(ctx, `· ${aw}`, rw - 28), rx + 14, 420 + i * 18);
  });

  // 5. Bottom 6-Person Crew Roster
  ctx.fillStyle = '#16324F';
  ctx.font = `800 13px ${fontSans}`;
  ctx.fillText('核心六人車隊陣容與羈絆', 48, 514);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#57483D';
  ctx.font = `700 12px ${fontMono}`;
  ctx.fillText(new Date().toISOString().slice(0, 10), W - 48, 514);
  ctx.textAlign = 'left';

  const roster = state.crew.slice(0, 6);
  const crewGap = 10;
  const crewW = Math.floor((W - 96 - crewGap * 5) / 6);
  const crewY = 524;
  const crewH = 112;

  roster.forEach((member, idx) => {
    const cx = 48 + idx * (crewW + crewGap);
    const bond = state.crewBonds?.[member.id] ?? 0;
    const bondLv = bond >= 100 ? 3 : bond >= 50 ? 2 : 1;

    ctx.fillStyle = '#FBF6EC';
    ctx.fillRect(cx, crewY, crewW, crewH);
    ctx.strokeStyle = '#16324F';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, crewY, crewW, crewH);

    // Top color accent strip
    ctx.fillStyle = member.accentColor || '#16324F';
    ctx.fillRect(cx, crewY, crewW, 6);

    ctx.fillStyle = '#16324F';
    ctx.font = `900 14px ${fontSans}`;
    ctx.fillText(truncateText(ctx, member.name, crewW - 16), cx + 10, crewY + 30);

    ctx.fillStyle = '#57483D';
    ctx.font = `700 11.5px ${fontSans}`;
    ctx.fillText(truncateText(ctx, member.roleTitle, crewW - 16), cx + 10, crewY + 50);

    ctx.fillStyle = '#2D6A5B';
    ctx.font = `800 11.5px ${fontMono}`;
    ctx.fillText(`Lv.${bondLv} (${bond}/100)`, cx + 10, crewY + 78);

    // Mini bond bar
    ctx.fillStyle = '#EDE4D6';
    ctx.fillRect(cx + 10, crewY + 90, crewW - 20, 6);
    ctx.fillStyle = bondLv === 3 ? '#C8A45D' : '#2D6A5B';
    ctx.fillRect(cx + 10, crewY + 90, ((crewW - 20) * Math.max(0, Math.min(100, bond))) / 100, 6);
  });

  // 6. Trigger PNG download
  const safeName =
    state.teamName
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '-')
      .replace(/\s+/g, '-') || 'team';
  const filename = `${safeName}-season-poster.png`;

  const triggerHref = (href: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (typeof canvas.toBlob === 'function') {
    await new Promise<void>((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          triggerHref(url);
          window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        } else {
          triggerHref(canvas.toDataURL('image/png'));
        }
        resolve();
      }, 'image/png');
    });
    return;
  }

  triggerHref(canvas.toDataURL('image/png'));
}
