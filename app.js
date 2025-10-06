// Game configuration
const GAME_CONFIG = {
    canvasWidth: 800,
    canvasHeight: 400,
    gravity: 0.5,
    jumpStrength: -12,
    moveSpeed: 4,
    playerWidth: 16,
    playerHeight: 32
};

// Game data from provided JSON
const PLATFORMS = [
    {x: 0, y: 370, width: 800, height: 30, color: "#8B4513"},
    {x: 200, y: 280, width: 120, height: 20, color: "#8B4513"},
    {x: 400, y: 220, width: 120, height: 20, color: "#8B4513"},
    {x: 600, y: 160, width: 120, height: 20, color: "#8B4513"}
];

const OBSTACLES = [
    {x: 150, y: 350, width: 20, height: 20, color: "#FF0000"},
    {x: 350, y: 260, width: 20, height: 20, color: "#FF0000"},
    {x: 550, y: 140, width: 20, height: 20, color: "#FF0000"}
];

const GOAL = {x: 640, y: 120, width: 40, height: 40, color: "#00FF00"};

// Game states
const GAME_STATES = {
    START: 'start',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'gameOver',
    VICTORY: 'victory'
};

// Game variables
let canvas, ctx;
let gameState = GAME_STATES.START;
let animationId;
let keys = {};
let score = 0;
let lives = 3;
let lastCollisionTime = 0;

// Player object
let player = {
    x: 50,
    y: 320,
    velX: 0,
    velY: 0,
    onGround: false,
    direction: 1
};

// Initialize game
function initGame() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    // Set up event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    
    // Initial render
    render();
}

// Handle keyboard input
function handleKeyDown(e) {
    keys[e.key] = true;
    
    // Prevent default for game keys
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 's', 'd'].includes(e.key)) {
        e.preventDefault();
    }
}

function handleKeyUp(e) {
    keys[e.key] = false;
}

// Start game
function startGame() {
    gameState = GAME_STATES.PLAYING;
    score = 0;
    lives = 3;
    lastCollisionTime = 0;
    resetPlayer();
    updateUI();
    hideAllOverlays();
    gameLoop();
}

// Reset player to starting position
function resetPlayer() {
    player.x = 50;
    player.y = 320;
    player.velX = 0;
    player.velY = 0;
    player.onGround = false;
    player.direction = 1;
}

// Pause/resume game
function pauseGame() {
    if (gameState === GAME_STATES.PLAYING) {
        gameState = GAME_STATES.PAUSED;
        document.getElementById('pauseBtn').textContent = 'Resume';
        cancelAnimationFrame(animationId);
    } else if (gameState === GAME_STATES.PAUSED) {
        gameState = GAME_STATES.PLAYING;
        document.getElementById('pauseBtn').textContent = 'Pause';
        gameLoop();
    }
}

// Restart game
function restartGame() {
    cancelAnimationFrame(animationId);
    document.getElementById('pauseBtn').textContent = 'Pause';
    startGame();
}

// Game loop
function gameLoop() {
    if (gameState === GAME_STATES.PLAYING) {
        update();
        render();
        animationId = requestAnimationFrame(gameLoop);
    }
}

// Update game logic
function update() {
    // Handle player input
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
        player.velX = -GAME_CONFIG.moveSpeed;
        player.direction = -1;
    } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
        player.velX = GAME_CONFIG.moveSpeed;
        player.direction = 1;
    } else {
        player.velX = 0;
    }
    
    // Jumping
    if ((keys['ArrowUp'] || keys['w'] || keys['W'] || keys[' ']) && player.onGround) {
        player.velY = GAME_CONFIG.jumpStrength;
        player.onGround = false;
    }
    
    // Apply physics
    player.x += player.velX;
    player.y += player.velY;
    player.velY += GAME_CONFIG.gravity;
    
    // Reset ground state before collision check
    player.onGround = false;
    
    // Check all collisions
    checkCollisions();
    
    // Update score
    if (gameState === GAME_STATES.PLAYING) {
        score += 1;
        updateUI();
    }
}

// Simple and reliable collision detection
function rectanglesOverlap(r1, r2) {
    return !(r1.x + r1.width <= r2.x || 
             r2.x + r2.width <= r1.x || 
             r1.y + r1.height <= r2.y || 
             r2.y + r2.height <= r1.y);
}

// Check collisions
function checkCollisions() {
    const currentTime = Date.now();
    
    // Create player collision rectangle
    const playerRect = {
        x: player.x,
        y: player.y,
        width: GAME_CONFIG.playerWidth,
        height: GAME_CONFIG.playerHeight
    };
    
    // Platform collisions - check if player should land on platforms
    PLATFORMS.forEach(platform => {
        if (rectanglesOverlap(playerRect, platform)) {
            // If player is falling and above the platform, land on it
            if (player.velY >= 0 && player.y < platform.y) {
                player.y = platform.y - GAME_CONFIG.playerHeight;
                player.velY = 0;
                player.onGround = true;
            }
        }
    });
    
    // Obstacle collisions - check with cooldown to prevent multiple hits
    if (currentTime - lastCollisionTime > 800) { // Shorter cooldown for testing
        OBSTACLES.forEach((obstacle, index) => {
            if (rectanglesOverlap(playerRect, obstacle)) {
                console.log(`Hit obstacle ${index}! Player at (${Math.round(player.x)}, ${Math.round(player.y)}), Obstacle at (${obstacle.x}, ${obstacle.y})`);
                hitObstacle();
                lastCollisionTime = currentTime;
                return;
            }
        });
    }
    
    // Goal collision
    if (rectanglesOverlap(playerRect, GOAL)) {
        console.log(`Goal reached! Player at (${Math.round(player.x)}, ${Math.round(player.y)}), Goal at (${GOAL.x}, ${GOAL.y})`);
        victory();
        return;
    }
    
    // Boundary collisions
    if (player.x < 0) {
        player.x = 0;
    }
    if (player.x + GAME_CONFIG.playerWidth > GAME_CONFIG.canvasWidth) {
        player.x = GAME_CONFIG.canvasWidth - GAME_CONFIG.playerWidth;
    }
    
    // Fall off screen - lose life
    if (player.y > GAME_CONFIG.canvasHeight + 50) {
        if (currentTime - lastCollisionTime > 800) {
            console.log('Fell off screen!');
            hitObstacle();
            lastCollisionTime = currentTime;
        }
    }
}

// Handle hitting obstacle
function hitObstacle() {
    lives--;
    console.log(`Lives remaining: ${lives}`);
    
    if (lives <= 0) {
        gameOver();
    } else {
        // Reset player position
        resetPlayer();
        updateUI();
    }
}

// Victory condition
function victory() {
    gameState = GAME_STATES.VICTORY;
    score += 1000;
    updateUI();
    showVictoryScreen();
    cancelAnimationFrame(animationId);
}

// Game over
function gameOver() {
    gameState = GAME_STATES.GAME_OVER;
    updateUI();
    showGameOverScreen();
    cancelAnimationFrame(animationId);
}

// Render game
function render() {
    // Clear canvas
    ctx.clearRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);
    
    // Draw background
    drawBackground();
    
    // Draw game elements
    drawPlatforms();
    drawObstacles();
    drawGoal();
    drawPlayer();
}

// Draw background
function drawBackground() {
    // Sky gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, GAME_CONFIG.canvasHeight);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#E0F6FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_CONFIG.canvasWidth, GAME_CONFIG.canvasHeight);
    
    // Simple clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(150, 60, 20, 0, Math.PI * 2);
    ctx.arc(170, 60, 25, 0, Math.PI * 2);
    ctx.arc(190, 60, 20, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(500, 80, 18, 0, Math.PI * 2);
    ctx.arc(515, 80, 22, 0, Math.PI * 2);
    ctx.arc(530, 80, 18, 0, Math.PI * 2);
    ctx.fill();
}

// Draw platforms
function drawPlatforms() {
    PLATFORMS.forEach(platform => {
        ctx.fillStyle = platform.color;
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        
        // Add texture
        ctx.fillStyle = '#654321';
        ctx.fillRect(platform.x, platform.y, platform.width, 3);
    });
}

// Draw obstacles with more visible design
function drawObstacles() {
    OBSTACLES.forEach(obstacle => {
        // Main obstacle body
        ctx.fillStyle = obstacle.color;
        ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        
        // Add spike design to make them more dangerous looking
        ctx.fillStyle = '#AA0000';
        ctx.beginPath();
        ctx.moveTo(obstacle.x + obstacle.width/2, obstacle.y);
        ctx.lineTo(obstacle.x, obstacle.y + obstacle.height);
        ctx.lineTo(obstacle.x + obstacle.width, obstacle.y + obstacle.height);
        ctx.closePath();
        ctx.fill();
        
        // Add border for better visibility
        ctx.strokeStyle = '#800000';
        ctx.lineWidth = 2;
        ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    });
}

// Draw goal with more visible design
function drawGoal() {
    ctx.fillStyle = GOAL.color;
    ctx.fillRect(GOAL.x, GOAL.y, GOAL.width, GOAL.height);
    
    // Add flag pattern
    ctx.fillStyle = '#00AA00';
    for (let i = 0; i < 4; i++) {
        ctx.fillRect(GOAL.x + 5, GOAL.y + i * 10, GOAL.width - 10, 4);
    }
    
    // Add border for better visibility
    ctx.strokeStyle = '#00AA00';
    ctx.lineWidth = 2;
    ctx.strokeRect(GOAL.x, GOAL.y, GOAL.width, GOAL.height);
    
    // Add "GOAL" text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('GOAL', GOAL.x + GOAL.width/2, GOAL.y + GOAL.height/2 + 4);
}

// Draw player (stickman)
function drawPlayer() {
    const centerX = player.x + GAME_CONFIG.playerWidth / 2;
    const y = player.y;
    
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX, y + 6, 4, 0, Math.PI * 2);
    ctx.stroke();
    
    // Body
    ctx.beginPath();
    ctx.moveTo(centerX, y + 10);
    ctx.lineTo(centerX, y + 22);
    ctx.stroke();
    
    // Arms with simple animation
    const armOffset = player.velX !== 0 ? Math.sin(Date.now() * 0.01) * 2 : 0;
    ctx.beginPath();
    ctx.moveTo(centerX, y + 14);
    ctx.lineTo(centerX - 6 + armOffset, y + 18);
    ctx.moveTo(centerX, y + 14);
    ctx.lineTo(centerX + 6 - armOffset, y + 18);
    ctx.stroke();
    
    // Legs with simple animation
    const legOffset = player.velX !== 0 ? Math.sin(Date.now() * 0.015) * 3 : 0;
    ctx.beginPath();
    ctx.moveTo(centerX, y + 22);
    ctx.lineTo(centerX - 4 + legOffset, y + 30);
    ctx.moveTo(centerX, y + 22);
    ctx.lineTo(centerX + 4 - legOffset, y + 30);
    ctx.stroke();
    
    // Draw player collision box for debugging (semi-transparent red)
    if (gameState === GAME_STATES.PLAYING) {
        ctx.strokeStyle = 'rgba(0, 0, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(player.x, player.y, GAME_CONFIG.playerWidth, GAME_CONFIG.playerHeight);
    }
}

// Update UI elements
function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('lives').textContent = lives;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('victoryScore').textContent = score;
}

// Show/hide overlays
function hideAllOverlays() {
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('victoryScreen').classList.add('hidden');
}

function showGameOverScreen() {
    document.getElementById('gameOverScreen').classList.remove('hidden');
    document.getElementById('gameOverScreen').classList.add('fade-in');
}

function showVictoryScreen() {
    document.getElementById('victoryScreen').classList.remove('hidden');
    document.getElementById('victoryScreen').classList.add('fade-in');
}

// Initialize game when page loads
window.addEventListener('load', initGame);