const canvas = document.getElementById('bg-canvas');
const ctx    = canvas.getContext('2d');

// Katakana + kanji + latin glitch chars for Night City flavor
const CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン' +
              '電気都市夜光影血刃龍鬼神零壱弐参四五六七八九十' +
              '0123456789ABCDEF><|/\\{}[];:';

const FONT_SIZE = 14;

// Neon color palette — Night City
const COLORS = [
    '#ff0090', // hot pink
    '#00fff9', // electric cyan
    '#bf00ff', // neon purple
    '#ff6600', // orange neon
    '#00ff41', // matrix green (accent)
    '#fff700', // yellow neon
];

let columns = [];

function init() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    const count = Math.floor(canvas.width / FONT_SIZE);
    columns = [];
    for (let i = 0; i < count; i++) {
        columns.push({
            y:       Math.random() * -canvas.height,
            speed:   0.5 + Math.random() * 1.8,
            color:   COLORS[Math.floor(Math.random() * COLORS.length)],
            length:  6 + Math.floor(Math.random() * 20),
            chars:   [],
            glitch:  Math.random() < 0.08,
        });
    }
}

function randomChar() {
    return CHARS[Math.floor(Math.random() * CHARS.length)];
}

function draw() {
    // Fade trail
    ctx.fillStyle = 'rgba(5, 2, 14, 0.18)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.font = `${FONT_SIZE}px 'Courier New', monospace`;

    columns.forEach((col, i) => {
        const x = i * FONT_SIZE;

        // Mutate chars slightly for glitch effect
        if (col.chars.length < col.length) {
            col.chars.push(randomChar());
        } else if (Math.random() < 0.04) {
            col.chars[Math.floor(Math.random() * col.chars.length)] = randomChar();
        }

        col.chars.forEach((ch, j) => {
            const y = col.y - j * FONT_SIZE;
            if (y < 0 || y > canvas.height) return;

            // Head char is bright white/color
            if (j === 0) {
                ctx.fillStyle = '#ffffff';
                ctx.shadowColor = col.color;
                ctx.shadowBlur = 12;
            } else {
                // Fade towards tail
                const alpha = 1 - j / col.length;
                ctx.fillStyle = col.color;
                ctx.shadowColor = col.color;
                ctx.shadowBlur = alpha * 8;
                ctx.globalAlpha = alpha * 0.85;
            }

            ctx.fillText(ch, x, y);
            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
        });

        col.y += col.speed;

        // Reset when off screen
        if (col.y - col.length * FONT_SIZE > canvas.height) {
            col.y      = -FONT_SIZE * 2;
            col.speed  = 0.5 + Math.random() * 1.8;
            col.color  = COLORS[Math.floor(Math.random() * COLORS.length)];
            col.length = 6 + Math.floor(Math.random() * 20);
            col.chars  = [];
            col.glitch = Math.random() < 0.08;
        }
    });
}

init();
setInterval(draw, 40); // ~25fps — léger sur le CPU

window.addEventListener('resize', init);
