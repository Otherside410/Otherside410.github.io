const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

let W, H;
let layerFar = [], layerMid = [], layerNear = [];

function rand(a, b) { return a + Math.random() * (b - a); }

function makeLayer(count, minH, maxH, minW, maxW) {
    const list = [];
    let x = 0;
    while (x < W + maxW) {
        const w = rand(minW, maxW);
        const h = rand(minH, maxH);
        list.push({ x, y: H - h, w, h });
        x += w + rand(1, 4);
    }
    return list;
}

function init() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;

    layerFar  = makeLayer(0, H * 0.12, H * 0.22, 18, 45);
    layerMid  = makeLayer(0, H * 0.25, H * 0.45, 35, 80);
    layerNear = makeLayer(0, H * 0.40, H * 0.65, 55, 130);

    draw();
}

function draw() {
    ctx.clearRect(0, 0, W, H);

    // ── Sky gradient ──
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0,    '#000008');
    sky.addColorStop(0.65, '#0d0020');
    sky.addColorStop(1,    '#1a0035');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // ── Horizon glow ──
    [
        { x: W * 0.20, color: '#ff0090', r: W * 0.40 },
        { x: W * 0.60, color: '#00fff9', r: W * 0.35 },
        { x: W * 0.85, color: '#bf00ff', r: W * 0.28 },
    ].forEach(g => {
        const grad = ctx.createRadialGradient(g.x, H, 20, g.x, H, g.r);
        grad.addColorStop(0,   hexA(g.color, 0.22));
        grad.addColorStop(0.5, hexA(g.color, 0.07));
        grad.addColorStop(1,   hexA(g.color, 0));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
    });

    // ── Building layers ──
    drawLayer(layerFar,  'rgba(6,2,18,0.75)',   false);
    drawLayer(layerMid,  'rgba(4,1,14,0.88)',   true);
    drawLayer(layerNear, 'rgba(2,0,10,0.97)',   true);

    // ── Ground fog ──
    const fog = ctx.createLinearGradient(0, H * 0.7, 0, H);
    fog.addColorStop(0, 'transparent');
    fog.addColorStop(1, 'rgba(10,0,25,0.7)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, W, H);
}

function drawLayer(layer, fillColor, drawWindows) {
    layer.forEach(b => {
        // Solid silhouette
        ctx.fillStyle = fillColor;
        ctx.fillRect(b.x, b.y, b.w, b.h);

        if (!drawWindows) return;

        // Sparse windows — warm yellow, very few neon
        const cols = Math.max(1, Math.floor(b.w / 12));
        const rows = Math.max(1, Math.floor(b.h / 18));

        for (let c = 0; c < cols; c++) {
            for (let r = 0; r < rows; r++) {
                if (Math.random() > 0.18) continue; // only 18% lit

                const wx = b.x + 4 + c * 12;
                const wy = b.y + 8 + r * 18;
                const isNeon = Math.random() < 0.06; // 6% neon
                const color  = isNeon
                    ? ['#ff0090','#00fff9','#bf00ff'][Math.floor(Math.random()*3)]
                    : `rgba(255, ${180 + Math.random()*60|0}, ${80 + Math.random()*60|0}, ${rand(0.4,0.75)})`;

                if (isNeon) {
                    ctx.shadowColor = color;
                    ctx.shadowBlur  = 8;
                }
                ctx.fillStyle = color;
                ctx.fillRect(wx, wy, 4, 6);
                ctx.shadowBlur = 0;
            }
        }
    });
}

function hexA(hex, a) {
    const r = parseInt(hex.slice(1,3), 16);
    const g = parseInt(hex.slice(3,5), 16);
    const b = parseInt(hex.slice(5,7), 16);
    return `rgba(${r},${g},${b},${a})`;
}

init();
window.addEventListener('resize', init);
