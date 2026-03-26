const fileInput = document.getElementById('file-input');
const playBtn = document.getElementById('play-btn');
const stopBtn = document.getElementById('stop-btn');
const glitchBtn = document.getElementById('glitch-btn');
const recordBtn = document.getElementById('record-btn');
const canvas = document.getElementById('image-canvas');
const ctx = canvas.getContext('2d');
const laser = document.getElementById('laser');

let audioCtx, oscillator, gainNode, analyser, filter;
let isPlaying = false;
let scanX = 0;
let animationId;

// --- FAILIDE ÜLESLAADIMINE (ИСПРАВЛЕНО ЗДЕСЬ) ---
fileInput.addEventListener('change', async () => {
    if (fileInput.files.length === 0) return;

    const file = fileInput.files[0];
    const formData = new FormData();
    formData.append('image', file);

    console.log("Saadan faili serverisse...");

    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) throw new Error("Serveri viga");

        const data = await response.json();
        console.log("Pilt laetud:", data.imageUrl);
        
        // Laeme pildi lõuendile (Canvas)
        const img = new Image();
        img.src = data.imageUrl;
        img.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            
            // Aktiveerime nupud
            playBtn.disabled = false;
            glitchBtn.disabled = false;
            recordBtn.disabled = false;
            
            // Lisame galeriisse (Funktsioon 10)
            const thumb = document.createElement('img');
            thumb.src = data.imageUrl;
            thumb.style.height = '50px';
            thumb.onclick = () => {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            };
            document.getElementById('gallery').appendChild(thumb);
        };
    } catch (err) {
        console.error("Viga!", err);
        alert("Pildi laadimine ebaõnnestus. Kontrolli serveri terminali.");
    }
});

// --- HELI JA ANALÜÜS (Sama mis varem, aga stabiilsem) ---
function initAudio() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    oscillator = audioCtx.createOscillator();
    gainNode = audioCtx.createGain();
    filter = audioCtx.createBiquadFilter();
    
    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    gainNode.gain.value = 0;
}

playBtn.addEventListener('click', () => {
    initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    isPlaying = true;
    playBtn.disabled = true;
    stopBtn.disabled = false;
    laser.style.display = 'block';
    renderFrame();
});

stopBtn.addEventListener('click', () => {
    isPlaying = false;
    gainNode.gain.value = 0;
    playBtn.disabled = false;
    stopBtn.disabled = true;
    laser.style.display = 'none';
    cancelAnimationFrame(animationId);
});

function renderFrame() {
    if (!isPlaying) return;

    laser.style.left = scanX + 'px';
    const imgData = ctx.getImageData(scanX, 0, 1, canvas.height).data;
    
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < imgData.length; i += 4) {
        r += imgData[i]; g += imgData[i+1]; b += imgData[i+2];
    }
    
    const avgR = r / canvas.height;
    const avgG = g / canvas.height;
    const avgB = b / canvas.height;

    // Muusika parameetrid (Funktsioon 2)
    oscillator.frequency.setTargetAtTime(100 + avgR * 2, audioCtx.currentTime, 0.05);
    gainNode.gain.setTargetAtTime(avgG / 255 * 0.5, audioCtx.currentTime, 0.05);
    
    // Tausta värv (Funktsioon 6)
    document.body.style.backgroundColor = `rgb(${avgR/4}, ${avgG/4}, ${avgB/4})`;

    scanX = (scanX + 1) % canvas.width;
    animationId = requestAnimationFrame(renderFrame);
}