

const levelsData = [

    { target: ["OIL", "SOIL", "SOLID"], letters: ["S", "O", "L", "I", "D"] },
    { target: ["PIE", "PRE", "PRIZE"], letters: ["P", "R", "I", "Z", "E"] },
    { target: ["NO", "ONE", "PHONE"], letters: ["P", "H", "O", "N", "E"] },
    { target: ["ARE", "DARE", "HEAD"], letters: ["H", "E", "A", "D", "R"] },
    { target: ["TIE", "WIRE", "WRITE"], letters: ["W", "R", "I", "T", "E"] },
    { target: ["TAP", "LATE", "PATEL"], letters: ["T", "A", "P", "E", "L"] },
    { target: ["CAT", "RAT", "ACTOR"], letters: ["C", "A", "T", "O", "R"] },
    { target: ["BAD", "ROAD", "BROAD"], letters: ["B", "R", "O", "A", "D"] },
    { target: ["TOP", "PORT", "ROPE"], letters: ["T", "O", "P", "R", "E"] },
    { target: ["PAN", "PENT", "TAPE"], letters: ["P", "A", "N", "T", "E"] }
];

let currentLevel = 0;
let coins = 0;
let solvedCount = 0;
let isDragging = false;
let selectedLetters = [];
let linePoints = [];
let extraWordsFound = [];

const swipePath = document.getElementById('swipe-line-path');

function playSound(id) {
    const audio = document.getElementById(id);
    if (audio) {
        audio.currentTime = 0;
        audio.play().catch(e => console.log("Sound play error:", e));
    }
}

function loadLevel() {
    const data = levelsData[currentLevel];
    document.getElementById('level-num').innerText = currentLevel + 1;
    solvedCount = 0; selectedLetters = []; linePoints = [];
    extraWordsFound = [];

    // Bonus words
    const container = document.getElementById('words-container');
    if (container) container.innerHTML = '';

    swipePath.setAttribute('d', '');
    document.getElementById('main-game-content').classList.remove('blur-active');
    document.querySelectorAll('.overlay').forEach(o => o.style.display = 'none');

    const area = document.getElementById('word-target-area');
    area.innerHTML = '';
    data.target.forEach((word, idx) => {
        const row = document.createElement('div');
        row.className = 'word-grid-row';
        row.id = `row-${idx}`;
        word.split('').forEach(() => {
            const slot = document.createElement('div');
            slot.className = 'letter-slot';
            row.appendChild(slot);
        });
        area.appendChild(row);
    });

    const circle = document.getElementById('letter-circle');
    circle.innerHTML = '';
    const r = 90;
    data.letters.forEach((l, i) => {
        const angle = (i / data.letters.length) * Math.PI * 2 - Math.PI / 2;
        const x = 130 + r * Math.cos(angle) - 27.5;
        const y = 130 + r * Math.sin(angle) - 27.5;
        const btn = document.createElement('div');
        btn.className = 'input-letter';
        btn.innerText = l;
        btn.style.left = x + 'px'; btn.style.top = y + 'px';
        btn.onmousedown = btn.ontouchstart = (e) => startDrag(e, l, btn);
        btn.onmouseenter = () => continueDrag(l, btn);
        circle.appendChild(btn);
    });

    document.ontouchmove = (e) => {
        if (!isDragging) return;
        const touch = e.touches[0];
        const el = document.elementFromPoint(touch.clientX, touch.clientY);
        if (el && el.className === 'input-letter' && !selectedLetters.includes(el.innerText)) {
            continueDrag(el.innerText, el);
        }
    };
}

function updateLine() {
    if (linePoints.length < 1) return;
    let d = `M ${linePoints[0].x} ${linePoints[0].y}`;
    for (let i = 1; i < linePoints.length; i++) {
        d += ` L ${linePoints[i].x} ${linePoints[i].y}`;
    }
    swipePath.setAttribute('d', d);
}

function getCenter(node) {
    const rect = node.getBoundingClientRect();
    const container = document.getElementById('input-area').getBoundingClientRect();
    return {
        x: rect.left + rect.width / 2 - container.left,
        y: rect.top + rect.height / 2 - container.top
    };
}

function startDrag(e, l, node) {
    e.preventDefault();
    isDragging = true;
    selectedLetters = [l];
    linePoints = [getCenter(node)];
    node.style.background = '#a69d7e';
    playSound('drag-sound');
    updateLine();
}

function continueDrag(l, node) {
    if (!isDragging || selectedLetters.includes(l)) return;
    selectedLetters.push(l);
    linePoints.push(getCenter(node));
    node.style.background = '#a69d7e';
    playSound('drag-sound');
    updateLine();
}

document.onmouseup = document.ontouchend = () => {
    if (!isDragging) return;
    isDragging = false;
    const word = selectedLetters.join('');
    checkWord(word);
    swipePath.setAttribute('d', '');
    document.querySelectorAll('.input-letter').forEach(b => b.style.background = '#ffe0b2');
};

async function checkWord(word) {
    const data = levelsData[currentLevel];
    const idx = data.target.indexOf(word);

    if (idx !== -1) {
        const slots = document.getElementById(`row-${idx}`).children;
        if (slots[0].innerText === '') {
            word.split('').forEach((char, i) => slots[i].innerText = char);
            solvedCount++;
            coins += 50;
            document.getElementById('coins-count').innerText = coins;
            playSound('success-sound');
            if (solvedCount === data.target.length) {
                setTimeout(() => {
                    document.getElementById('main-game-content').classList.add('blur-active');
                    document.getElementById('nav-buttons-container').style.display = 'flex';
                }, 500);
            }
        }
    }
    // Bonus Word Logic
    else if (word.length >= 3 && !extraWordsFound.includes(word)) {
        const isReal = await verifyWithAPI(word);
        if (isReal) {
            extraWordsFound.push(word);
            addBonusToUI(word);
            coins += 10;
            document.getElementById('coins-count').innerText = coins;
            playSound('success-sound');
        } else {
            triggerError();
        }
    } else if (word.length >= 2) {
        triggerError();
    }
}

async function verifyWithAPI(word) {
    try {
        const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
        return res.ok;
    } catch (e) { return false; }
}

function addBonusToUI(word) {
    const container = document.getElementById('words-container');
    if (container) {
        const tag = document.createElement('div');
        tag.className = 'found-word-tag';
        tag.innerText = word;
        container.appendChild(tag);
    }
}

function triggerError() {
    playSound('wrong-sound');
    const circle = document.getElementById('letter-circle');
    circle.classList.add('shake-effect');
    setTimeout(() => circle.classList.remove('shake-effect'), 300);
}

function nextLevel() {
    if (currentLevel < levelsData.length - 1) {
        currentLevel++; loadLevel();
    } else {
        document.getElementById('nav-buttons-container').style.display = 'none';
        document.getElementById('final-win-screen').style.display = 'flex';
    }
}

function goBackLevel() { if (currentLevel > 0) { currentLevel--; loadLevel(); } }
function resetGame() { currentLevel = 0; coins = 0; document.getElementById('coins-count').innerText = 0; loadLevel(); }

loadLevel();


function nextLevel() {
    playSound('click-sound');
    if (currentLevel < levelsData.length - 1) {
        currentLevel++;
        loadLevel();
    } else {
        document.getElementById('nav-buttons-container').style.display = 'none';
        document.getElementById('final-win-screen').style.display = 'flex';
    }
}

function goBackLevel() {
    playSound('click-sound');
    if (currentLevel > 0) {
        currentLevel--;
        loadLevel();
    }
}