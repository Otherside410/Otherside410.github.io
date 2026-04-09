const canvas = document.getElementById('bg-canvas');
const ctx    = canvas.getContext('2d');

let W, H;
let buildings = [];
let particles = [];

// Night City color palette
const NEON = ['#ff0090', '#00fff9', '#bf00ff', '#ff6600', '#fff700'];

// ── Helpers ──────────────────────────────────────────────

function rand(min, max) { return min + Math.random() * (max - min); }
function pick(arr)       { return arr[Math.floor(Math.random() * arr.length)]; }

// ── Buildings ────────────────────────────────────────────

function makeSkyline(layerCount, opts) {
    const list = [];
    let x = 0;
    while (x < W + opts.maxW) {
        const w = rand(opts.minW, opts.maxW);
        const h = rand(opts.minH, opts.maxH);
        const y = H - h;

        // Windows
        const wins = [];
        if (opts.windows) {
            const cols = Math.floor(w / 10);
            const rows = Math.floor(h / 14);
            for (let c = 0; c < cols; c++) {
                for (let r = 0; r < rows; r++) {
                    if (Math.random() < 0.35) {
                        wins.push({
                            x: x + 4 + c * 10,
                            y: y + 6 + r * 14,
                            color: Math.random() < 0.15 ? pick(NEON) : `rgba(255,220,180,${rand(0.3,0.7)})`,
                            neon: Math.random() < 0.15,
                        });
                    }
                }
            }
        }

        // Rooftop antenna / sign
        const hasSign = opts.signs && Math.random() < 0.3;
        const signColor = pick(NEON);

        list.push({ x, y, w, h, wins, hasSign, signColor, layer: layerCount });
        x += w - rand(0, opts.overlap || 0);
    }
    return list;
}

function initScene() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;

    // 3 layers: far (small), mid, near (tall)
    buildings = [
        ...makeSkyline(0, { minW: 20, maxW: 55,  minH: H * 0.10, maxH: H * 0.22, windows: false, signs: false }),
        ...makeSkyline(1, { minW: 35, maxW: 90,  minH: H * 0.22, maxH: H * 0.42, windows: true,  signs: true,  overlap: 10 }),
        ...makeSkyline(2, { minW: 60, maxW: 140, minH: H * 0.35, maxH: H * 0.62, windows: true,  signs: true,  overlap: 20 }),
    ];

    // Floating dust particles
    particles = Array.from({ length: 80 }, () => ({
        x:     rand(0, W),
        y:     rand(0, H),
        r:     rand(0.5, 2),
        speed: rand(0.1, 0.4),
        alpha: rand(0.05, 0.3),
        color: pick(NEON),
    }));
}

// ── Draw ─────────────────────────────────────────────────

function drawSky() {
    // Deep dark sky — black at top, dark purple at horizon
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.75);
    sky.addColorStop(0,   '#000008');
    sky.addColorStop(0.5, '#08001a');
    sky.addColorStop(1,   '#1a0030');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
}

function drawHorizonGlow() {
    // Neon city glow bleeding up from horizon
    const glows = [
        { color: '#ff0090', x: W * 0.25, r: W * 0.35 },
        { color: '#00fff9', x: W * 0.65, r: W * 0.30 },
        { color: '#bf00ff', x: W * 0.80, r: W * 0.25 },
        { color: '#ff6600', x: W * 0.10, r: W * 0.20 },
    ];

    glows.forEach(g => {
        const grad = ctx.createRadialGradient(g.x, H, 0, g.x, H, g.r);
        grad.addColorStop(0,   hexAlpha(g.color, 0.18));
        grad.addColorStop(0.5, hexAlpha(g.color, 0.06));
        grad.addColorStop(1,   'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
    });
}

function drawBuildings() {
    // Sort by layer so far ones render first
    const sorted = [...buildings].sort((a, b) => a.layer - b.layer);

    sorted.forEach(b => {
        const darkness = [0.85, 0.72, 0.60][b.layer];

        // Building body
        ctx.fillStyle = `rgba(4, 2, 12, ${darkness})`;
        ctx.fillRect(b.x, b.y, b.w, b.h);

        // Subtle edge highlight (neon light spill)
        ctx.strokeStyle = `rgba(191, 0, 255, 0.08)`;
        ctx.lineWidth   = 1;
        ctx.strokeRect(b.x, b.y, b.w, b.h);

        // Windows
        if (b.wins) {
            b.wins.forEach(win => {
                if (win.neon) {
                    ctx.shadowColor = win.color;
                    ctx.shadowBlur  = 6;
                }
                ctx.fillStyle = win.color;
                ctx.fillRect(win.x, win.y, 5, 7);
                ctx.shadowBlur = 0;
            });
        }

        // Rooftop neon sign / antenna
        if (b.hasSign) {
            const sx = b.x + b.w / 2;
            const sy = b.y;

            ctx.strokeStyle  = b.signColor;
            ctx.lineWidth    = 2;
            ctx.shadowColor  = b.signColor;
            ctx.shadowBlur   = 10;

            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx, sy - rand(10, 30));
            ctx.stroke();

            // Blinking dot at top
            ctx.fillStyle   = b.signColor;
            ctx.beginPath();
            ctx.arc(sx, sy - 12, 2, 0, Math.PI * 2);
            ctx.fill();

            ctx.shadowBlur  = 0;
        }
    });
}

function drawFog() {
    // Low-lying fog / atmospheric haze
    const fog = ctx.createLinearGradient(0, H * 0.5, 0, H);
    fog.addColorStop(0,   'transparent');
    fog.addColorStop(0.6, 'rgba(20, 0, 40, 0.25)');
    fog.addColorStop(1,   'rgba(10, 0, 20, 0.55)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, W, H);
}

function drawParticles() {
    particles.forEach(p => {
        ctx.globalAlpha  = p.alpha;
        ctx.fillStyle    = p.color;
        ctx.shadowColor  = p.color;
        ctx.shadowBlur   = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        p.y -= p.speed;
        if (p.y < 0) { p.y = H; p.x = rand(0, W); }
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur  = 0;
}

// ── Render loop ───────────────────────────────────────────

function render() {
    ctx.clearRect(0, 0, W, H);
    drawSky();
    drawHorizonGlow();
    drawBuildings();
    drawFog();
    drawParticles();
    requestAnimationFrame(render);
}

// ── Hex → rgba helper ─────────────────────────────────────

function hexAlpha(hex, a) {
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return `rgba(${r},${g},${b},${a})`;
}

// ── Init ──────────────────────────────────────────────────

initScene();
render();
window.addEventListener('resize', initScene);
