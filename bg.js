const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

let W, H, VP;
let time = 0, rafId;

let stars = [], rainDrops = [], particles = [];
let farBuildings = [], midBuildings = [], neonSigns = [], streetLights = [], roadStreaks = [];

const NEONS = ['#ff0090', '#00fff9', '#bf00ff', '#ff6600', '#fff700', '#00ff41'];

function rand(a, b) { return a + Math.random() * (b - a); }
function randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function hexA(hex, a) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${a})`;
}

// Perspective road edges
function roadX(side, y) {
    const t = Math.max(0, (y - VP.y) / (H - VP.y));
    const hw = W * 0.31 * t;
    return side === 'left' ? VP.x - hw : VP.x + hw;
}

// ── Init ────────────────────────────────────────────────────────────────────
function init() {
    if (rafId) cancelAnimationFrame(rafId);
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    VP = { x: W * 0.5, y: H * 0.40 };

    buildStars();
    buildRain();
    buildParticles();
    buildFarBuildings();
    buildMidBuildings();
    buildStreetLights();
    buildRoadStreaks();

    rafId = requestAnimationFrame(loop);
}

// ── Scene builders ──────────────────────────────────────────────────────────
function buildStars() {
    stars = Array.from({ length: 140 }, () => ({
        x: rand(0, W), y: rand(0, VP.y * 0.92),
        r: rand(0.2, 1.4),
        brightness: rand(0.3, 1),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.01, 0.04),
    }));
}

function buildRain() {
    rainDrops = Array.from({ length: 260 }, () => ({
        x: rand(0, W), y: rand(-H, H),
        len: rand(9, 22),
        speed: rand(12, 20),
        alpha: rand(0.07, 0.22),
    }));
}

function buildParticles() {
    particles = Array.from({ length: 45 }, () => {
        const color = pick(NEONS);
        return {
            x: rand(0, W), y: rand(VP.y, H),
            vx: rand(-0.3, 0.3), vy: rand(-0.4, -1.8),
            r: rand(0.5, 2), color,
            alpha: rand(0.3, 0.85),
            life: rand(0, 300), maxLife: rand(120, 320),
        };
    });
}

function buildFarBuildings() {
    farBuildings = [];
    let x = 0;
    while (x < W) {
        const w = rand(25, 75);
        const h = rand(H * 0.05, H * 0.20);
        const windows = [];
        const cols = Math.max(1, Math.floor(w / 7));
        const rows = Math.max(1, Math.floor(h / 10));
        for (let c = 0; c < cols; c++)
            for (let r = 0; r < rows; r++)
                if (Math.random() < 0.11)
                    windows.push({ x: 2 + c * 7, y: 3 + r * 10, color: pick(NEONS), alpha: rand(0.2, 0.5) });
        farBuildings.push({ x, y: VP.y - h, w, h, windows });
        x += w + rand(0, 5);
    }
}

function buildMidBuildings() {
    midBuildings = [];
    neonSigns = [];

    function addBuilding(bx, bw) {
        const aboveH = rand(H * 0.10, H * 0.40);
        const by = VP.y - aboveH;
        const bh = H - by; // extends to screen bottom

        // Windows
        const windows = [];
        const cols = Math.max(1, Math.floor(bw / 14));
        const rows = Math.max(1, Math.floor(aboveH / 19)); // only above horizon
        for (let c = 0; c < cols; c++) {
            for (let r = 0; r < rows; r++) {
                if (Math.random() > 0.21) continue;
                const isNeon = Math.random() < 0.09;
                windows.push({
                    x: 4 + c * 14, y: 6 + r * 19,
                    w: 5, h: 7,
                    isNeon,
                    color: isNeon ? pick(NEONS) : null,
                    warmR: 175 + Math.random() * 65 | 0,
                    warmG: 80 + Math.random() * 55 | 0,
                    alpha: rand(0.4, 0.78),
                });
            }
        }

        // Neon signs on facade
        const signCount = randInt(1, 3);
        for (let i = 0; i < signCount; i++) {
            const sw = rand(bw * 0.35, bw * 0.72);
            const sh = rand(10, 26);
            const sx = bx + rand(3, Math.max(4, bw - sw - 3));
            const sy = by + rand(6, Math.min(aboveH * 0.5, aboveH - sh - 4));
            neonSigns.push({
                x: sx, y: sy, w: sw, h: sh,
                color: pick(NEONS),
                segments: randInt(2, 4),
                phase: rand(0, Math.PI * 2),
                speed: rand(0.02, 0.08),
                baseAlpha: rand(0.7, 1.0),
                vertical: false,
            });
        }
        // Hanging vertical sign
        if (Math.random() < 0.38) {
            const sw = rand(13, 22);
            const sh = rand(38, 80);
            neonSigns.push({
                x: bx + rand(6, Math.max(7, bw - sw - 6)),
                y: by + rand(4, Math.min(22, aboveH * 0.3)),
                w: sw, h: sh,
                color: pick(NEONS),
                segments: randInt(2, 5),
                phase: rand(0, Math.PI * 2),
                speed: rand(0.03, 0.1),
                baseAlpha: rand(0.65, 1.0),
                vertical: true,
            });
        }

        // Rooftop antenna
        const antennaH = Math.random() < 0.45 ? rand(8, 22) : 0;

        midBuildings.push({ x: bx, y: by, w: bw, h: bh, aboveH, windows, antennaH });
    }

    // Left corridor
    let x = 0;
    while (x < W * 0.28) {
        const w = rand(48, 135); addBuilding(x, w); x += w + rand(2, 10);
    }
    // Right corridor
    x = W * 0.72;
    while (x < W + 20) {
        const w = rand(48, 135); addBuilding(x, w); x += w + rand(2, 10);
    }
}

function buildStreetLights() {
    streetLights = [];
    const steps = 6;
    for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps;
        const y = VP.y + t * (H - VP.y) * 0.90;
        const scale = 0.1 + t * 0.9;
        ['left', 'right'].forEach(side => {
            const baseX = roadX(side, y);
            const x = side === 'left' ? baseX - 6 * scale : baseX + 6 * scale;
            streetLights.push({ x, y, scale, side, color: pick(NEONS) });
        });
    }
}

function buildRoadStreaks() {
    roadStreaks = [];
    for (let i = 0; i < 14; i++) {
        const y = VP.y + rand(8, H - VP.y - 8);
        const lx = roadX('left', y), rx = roadX('right', y);
        roadStreaks.push({
            y,
            x1: lx + rand(0, (rx - lx) * 0.25),
            x2: rx - rand(0, (rx - lx) * 0.25),
            color: pick(NEONS),
            alpha: rand(0.04, 0.16),
            width: rand(0.5, 2.5),
        });
    }
}

// ── Loop ────────────────────────────────────────────────────────────────────
function loop() {
    time++;
    update();
    draw();
    rafId = requestAnimationFrame(loop);
}

function update() {
    rainDrops.forEach(d => {
        d.y += d.speed; d.x += 1.5;
        if (d.y > H) { d.y = rand(-20, 0); d.x = rand(0, W); }
    });
    particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.life++;
        if (p.life >= p.maxLife || p.y < VP.y * 0.2) {
            p.x = rand(0, W); p.y = rand(VP.y * 0.5, H);
            p.life = 0; p.maxLife = rand(120, 320);
            p.vx = rand(-0.3, 0.3); p.vy = rand(-0.4, -1.8);
            p.color = pick(NEONS);
        }
    });
}

// ── Draw ────────────────────────────────────────────────────────────────────
function draw() {
    ctx.clearRect(0, 0, W, H);
    drawSky();
    drawStars();
    drawMoon();
    drawHorizonGlow();
    drawFarBuildings();
    drawMidBuildings();
    drawNeonSigns();
    drawRoad();
    drawRoadMarkings();
    drawRoadReflections();
    drawStreetLights();
    drawRain();
    drawParticles();
    drawFog();
}

function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, VP.y + 10);
    g.addColorStop(0,   '#000008');
    g.addColorStop(0.5, '#08001a');
    g.addColorStop(1,   '#140030');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, VP.y + 10);
}

function drawStars() {
    stars.forEach(s => {
        const t = 0.5 + 0.5 * Math.sin(s.phase + time * s.speed);
        ctx.globalAlpha = s.brightness * t;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

function drawMoon() {
    const mx = W * 0.82, my = VP.y * 0.28, mr = 18;
    const mg = ctx.createRadialGradient(mx, my, 0, mx, my, mr * 4);
    mg.addColorStop(0,   'rgba(191, 0, 255, 0.12)');
    mg.addColorStop(0.4, 'rgba(191, 0, 255, 0.04)');
    mg.addColorStop(1,   'rgba(191, 0, 255, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, my, mr * 4, 0, Math.PI * 2); ctx.fill();

    ctx.shadowColor = '#bf00ff';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#e8b8ff';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // Crater shadows
    ctx.fillStyle = 'rgba(100,40,160,0.35)';
    [[mx - 5, my - 3, 5], [mx + 4, my + 5, 3], [mx - 2, my + 6, 2.5]].forEach(([cx, cy, cr]) => {
        ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    });
}

function drawHorizonGlow() {
    [
        { x: W * 0.22, color: '#ff0090', r: W * 0.42 },
        { x: W * 0.52, color: '#00fff9', r: W * 0.33 },
        { x: W * 0.80, color: '#bf00ff', r: W * 0.28 },
    ].forEach(g => {
        const grad = ctx.createRadialGradient(g.x, VP.y, 0, g.x, VP.y, g.r);
        grad.addColorStop(0,   hexA(g.color, 0.26));
        grad.addColorStop(0.4, hexA(g.color, 0.07));
        grad.addColorStop(1,   hexA(g.color, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
    });
}

function drawFarBuildings() {
    farBuildings.forEach(b => {
        ctx.fillStyle = 'rgba(5,2,16,0.83)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        b.windows.forEach(w => {
            ctx.globalAlpha = w.alpha;
            ctx.fillStyle = hexA(w.color, 1);
            ctx.fillRect(b.x + w.x, b.y + w.y, 2, 3);
        });
        ctx.globalAlpha = 1;
    });
}

function drawMidBuildings() {
    midBuildings.forEach(b => {
        const g = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
        g.addColorStop(0, 'rgba(3,1,12,0.98)');
        g.addColorStop(1, 'rgba(7,2,22,0.98)');
        ctx.fillStyle = g;
        ctx.fillRect(b.x, b.y, b.w, b.h);

        // Antenna
        if (b.antennaH > 0) {
            ctx.fillStyle = 'rgba(15,5,35,0.95)';
            const ax = b.x + b.w * 0.5 - 1;
            ctx.fillRect(ax, b.y - b.antennaH, 1.5, b.antennaH);
            if (Math.sin(time * 0.06) > 0.65) {
                ctx.shadowColor = '#ff0090'; ctx.shadowBlur = 7;
                ctx.fillStyle = '#ff0090';
                ctx.beginPath(); ctx.arc(ax + 0.75, b.y - b.antennaH, 2, 0, Math.PI * 2); ctx.fill();
                ctx.shadowBlur = 0;
            }
        }

        // Windows (only above horizon)
        b.windows.forEach(w => {
            if (w.isNeon) {
                ctx.shadowColor = w.color; ctx.shadowBlur = 5;
                ctx.fillStyle = hexA(w.color, w.alpha);
            } else {
                ctx.fillStyle = `rgba(255,${w.warmR},${w.warmG},${w.alpha})`;
            }
            ctx.fillRect(b.x + w.x, b.y + w.y, w.w, w.h);
            ctx.shadowBlur = 0;
        });
    });
}

function drawNeonSigns() {
    neonSigns.forEach(s => {
        const flicker = 0.72 + 0.28 * Math.abs(Math.sin(s.phase + time * s.speed));
        const a = s.baseAlpha * flicker;

        ctx.shadowColor = s.color; ctx.shadowBlur = 15;
        ctx.strokeStyle = hexA(s.color, a);
        ctx.lineWidth = s.vertical ? 2.2 : 1.9;
        ctx.strokeRect(s.x, s.y, s.w, s.h);

        ctx.fillStyle = hexA(s.color, a * 0.11);
        ctx.fillRect(s.x, s.y, s.w, s.h);

        // Segment dividers (simulate characters)
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = hexA(s.color, a * 0.35);
        if (s.vertical) {
            const segH = s.h / s.segments;
            for (let i = 1; i < s.segments; i++) {
                ctx.beginPath(); ctx.moveTo(s.x + 2, s.y + i * segH);
                ctx.lineTo(s.x + s.w - 2, s.y + i * segH); ctx.stroke();
            }
        } else {
            const segW = s.w / s.segments;
            for (let i = 1; i < s.segments; i++) {
                ctx.beginPath(); ctx.moveTo(s.x + i * segW, s.y + 2);
                ctx.lineTo(s.x + i * segW, s.y + s.h - 2); ctx.stroke();
            }
        }
        ctx.shadowBlur = 0;
    });
}

function drawRoad() {
    // Central road trapezoid
    ctx.beginPath();
    ctx.moveTo(roadX('left',  VP.y), VP.y);
    ctx.lineTo(roadX('right', VP.y), VP.y);
    ctx.lineTo(roadX('right', H),    H);
    ctx.lineTo(roadX('left',  H),    H);
    ctx.closePath();
    const rg = ctx.createLinearGradient(0, VP.y, 0, H);
    rg.addColorStop(0,   '#07001a');
    rg.addColorStop(0.4, '#0b001e');
    rg.addColorStop(1,   '#100026');
    ctx.fillStyle = rg; ctx.fill();

    // Sidewalks
    ctx.fillStyle = 'rgba(6,2,16,0.97)';
    [[0, roadX('left', VP.y), roadX('left', H), 0],
     [W, roadX('right', VP.y), roadX('right', H), W]].forEach(([x1, x2, x3, x4]) => {
        ctx.beginPath();
        ctx.moveTo(x1, VP.y); ctx.lineTo(x2, VP.y);
        ctx.lineTo(x3, H);    ctx.lineTo(x4, H);
        ctx.closePath(); ctx.fill();
    });

    // Curb edge highlight
    [[roadX('left', VP.y), VP.y, roadX('left', H), H],
     [roadX('right', VP.y), VP.y, roadX('right', H), H]].forEach(([x1, y1, x2, y2]) => {
        ctx.strokeStyle = 'rgba(150,80,200,0.22)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });
}

function drawRoadMarkings() {
    const lanes = 4;
    const tLx = roadX('left', VP.y), tRx = roadX('right', VP.y);
    const bLx = roadX('left', H),    bRx = roadX('right', H);

    for (let l = 1; l < lanes; l++) {
        const t = l / lanes;
        const tx = tLx + (tRx - tLx) * t;
        const bx = bLx + (bRx - bLx) * t;
        const isCenter = l === lanes / 2;
        ctx.strokeStyle = isCenter ? 'rgba(255,240,80,0.55)' : 'rgba(150,140,180,0.22)';
        ctx.lineWidth = isCenter ? 1.6 : 0.9;
        ctx.setLineDash(isCenter ? [10, 15] : [6, 11]);
        ctx.beginPath(); ctx.moveTo(tx, VP.y); ctx.lineTo(bx, H); ctx.stroke();
    }
    ctx.setLineDash([]);
}

function drawRoadReflections() {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(roadX('left',  VP.y), VP.y);
    ctx.lineTo(roadX('right', VP.y), VP.y);
    ctx.lineTo(roadX('right', H),    H);
    ctx.lineTo(roadX('left',  H),    H);
    ctx.closePath(); ctx.clip();

    // Neon puddle glows
    [
        { x: VP.x - W * 0.10, color: '#ff0090' },
        { x: VP.x,             color: '#00fff9' },
        { x: VP.x + W * 0.10, color: '#bf00ff' },
    ].forEach(r => {
        const g = ctx.createRadialGradient(r.x, H, 0, r.x, VP.y + (H - VP.y) * 0.3, (H - VP.y) * 0.85);
        g.addColorStop(0,   hexA(r.color, 0.16));
        g.addColorStop(0.5, hexA(r.color, 0.04));
        g.addColorStop(1,   hexA(r.color, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, VP.y, W, H - VP.y);
    });

    // Horizontal wet-road streaks
    roadStreaks.forEach(s => {
        ctx.globalAlpha = s.alpha;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
        ctx.beginPath(); ctx.moveTo(s.x1, s.y); ctx.lineTo(s.x2, s.y); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.restore();
}

function drawStreetLights() {
    [...streetLights].sort((a, b) => a.y - b.y).forEach(l => {
        const poleH  = 60 * l.scale;
        const armLen = l.side === 'left' ? 14 * l.scale : -14 * l.scale;
        const bulbX  = l.x + armLen;
        const poleTop = l.y - poleH;

        // Pole + arm
        ctx.fillStyle = 'rgba(18,8,38,0.92)';
        ctx.fillRect(l.x - l.scale, poleTop, 2 * l.scale, poleH);
        ctx.fillRect(
            Math.min(l.x, bulbX) - l.scale,
            poleTop,
            Math.abs(armLen) + 2 * l.scale,
            1.5 * l.scale
        );

        // Glow cone
        const g = ctx.createRadialGradient(bulbX, poleTop, 0, bulbX, poleTop, 50 * l.scale);
        g.addColorStop(0,   hexA(l.color, 0.40));
        g.addColorStop(0.35, hexA(l.color, 0.10));
        g.addColorStop(1,   hexA(l.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(bulbX, poleTop, 50 * l.scale, 0, Math.PI * 2); ctx.fill();

        // Bulb
        ctx.shadowColor = l.color; ctx.shadowBlur = 12 * l.scale;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(bulbX, poleTop, 2.5 * l.scale, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;

        // Ground light pool
        const pg = ctx.createRadialGradient(bulbX, l.y, 0, bulbX, l.y, 35 * l.scale);
        pg.addColorStop(0,   hexA(l.color, 0.10));
        pg.addColorStop(1,   hexA(l.color, 0));
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.ellipse(bulbX, l.y, 35 * l.scale, 10 * l.scale, 0, 0, Math.PI * 2); ctx.fill();
    });
}

function drawRain() {
    ctx.save();
    rainDrops.forEach(d => {
        ctx.globalAlpha = d.alpha;
        ctx.strokeStyle = 'rgba(160,190,255,1)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + 2.5, d.y + d.len);
        ctx.stroke();
    });
    ctx.restore();
}

function drawParticles() {
    particles.forEach(p => {
        const ratio = Math.min(p.life / p.maxLife, 1);
        ctx.globalAlpha = p.alpha * Math.sin(ratio * Math.PI);
        ctx.shadowColor = p.color; ctx.shadowBlur = 5;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
}

function drawFog() {
    // Ground mist
    const gf = ctx.createLinearGradient(0, H * 0.74, 0, H);
    gf.addColorStop(0, 'transparent');
    gf.addColorStop(1, 'rgba(8,0,20,0.60)');
    ctx.fillStyle = gf; ctx.fillRect(0, 0, W, H);

    // Horizon atmospheric haze
    const hf = ctx.createLinearGradient(0, VP.y - 15, 0, VP.y + 35);
    hf.addColorStop(0, 'transparent');
    hf.addColorStop(0.5, 'rgba(12,0,30,0.28)');
    hf.addColorStop(1, 'transparent');
    ctx.fillStyle = hf; ctx.fillRect(0, VP.y - 15, W, 50);
}

init();
window.addEventListener('resize', init);
