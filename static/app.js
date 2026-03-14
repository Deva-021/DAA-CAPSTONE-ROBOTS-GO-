const canvas = document.getElementById('grid');
const ctx = canvas.getContext('2d');
const SCALE = 30;
const OFFSET = 400; 

let robots = [];
let timer = 0;
let interval = null;

async function calculateFlow() {
    if (interval) clearInterval(interval);
    timer = 0;

    const data = {
        destination: {
            x: parseInt(document.getElementById('destX').value),
            y: parseInt(document.getElementById('destY').value)
        },
        robots: JSON.parse(document.getElementById('robotJson').value)
    };

    try {
        const response = await fetch('/calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        robots = await response.json();
        updateUIList();
        startPlayback(data.destination);
    } catch (err) {
        alert("CRITICAL: Flask Server Not Found.");
    }
}

function updateUIList() {
    const list = document.getElementById('statusList');
    list.innerHTML = robots.map(r => `
        <div class="text-[10px] p-2 bg-slate-900/50 border border-slate-800 rounded">
            <span class="text-cyan-400 font-bold">ROBOT ${r.id}</span><br>
            LAUNCH: T+${r.launchTime}s | ARRIVE: T+${r.arrivalTime}s
        </div>
    `).join('');
}

function startPlayback(dest) {
    interval = setInterval(() => {
        draw(dest);

        // --- TIMER STOP LOGIC ---
        // Check if every robot has completed its path
        const allArrived = robots.every(r => {
            const timeMoving = timer - r.launchTime;
            return timeMoving >= r.path.length - 1;
        });

        if (allArrived && robots.length > 0) {
            clearInterval(interval);
            document.getElementById('clock').innerHTML = `T: ${timer}s <span style="color: #10b981; font-size: 12px;">[FINISHED]</span>`;
            return; 
        }

        timer++;
        document.getElementById('clock').innerText = `T: ${timer}s`;
    }, 1000);
}

function draw(dest) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Destination
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(OFFSET + (dest.x * SCALE) - 10, OFFSET - (dest.y * SCALE) - 10, 20, 20);

    robots.forEach(r => {
        // Always draw the Start Point
        ctx.strokeStyle = '#334155';
        ctx.beginPath();
        ctx.arc(OFFSET + (r.startX * SCALE), OFFSET - (r.startY * SCALE), 4, 0, Math.PI * 2);
        ctx.stroke();

        if (timer >= r.launchTime) {
            const step = timer - r.launchTime;
            const pathIdx = Math.min(step, r.path.length - 1);
            const pos = r.path[pathIdx];

            // DRAW TRAIL
            ctx.strokeStyle = 'rgba(34, 211, 238, 0.3)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(OFFSET + (r.startX * SCALE), OFFSET - (r.startY * SCALE));
            for (let i = 0; i <= pathIdx; i++) {
                ctx.lineTo(OFFSET + (r.path[i].x * SCALE), OFFSET - (r.path[i].y * SCALE));
            }
            ctx.stroke();

            // DRAW ROBOT
            ctx.fillStyle = (pathIdx === r.path.length - 1) ? '#10b981' : '#22d3ee';
            ctx.beginPath();
            ctx.arc(OFFSET + (pos.x * SCALE), OFFSET - (pos.y * SCALE), 8, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = 'white';
            ctx.font = '9px monospace';
            ctx.fillText(`R${r.id}`, OFFSET + (pos.x * SCALE) + 12, OFFSET - (pos.y * SCALE) - 12);
        }
    });
}