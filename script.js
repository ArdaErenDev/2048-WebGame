class SoundManager {
    constructor() {
        this.enabled = true;
        this.audioContext = null;
        this.initAudio();
    }
    
    initAudio() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }
    
    playMove() {
        if (!this.enabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.value = 300;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.1);
    }
    
    playMerge() {
        if (!this.enabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.value = 500;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.2);
    }
    
    playGameOver() {
        if (!this.enabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(200, this.audioContext.currentTime + 0.5);
        oscillator.type = 'sawtooth';
        
        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.5);
    }
    
    playWin() {
        if (!this.enabled || !this.audioContext) return;
        
        const notes = [523, 659, 784, 1047]; // C, E, G, High C
        notes.forEach((freq, index) => {
            setTimeout(() => {
                const oscillator = this.audioContext.createOscillator();
                const gainNode = this.audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(this.audioContext.destination);
                
                oscillator.frequency.value = freq;
                oscillator.type = 'sine';
                
                gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
                
                oscillator.start(this.audioContext.currentTime);
                oscillator.stop(this.audioContext.currentTime + 0.3);
            }, index * 100);
        });
    }
    
    toggle(enabled) {
        this.enabled = enabled;
    }
}

class GameManager {
    constructor() {
        this.game = null;
        this.soundManager = new SoundManager();
        this.settings = {
            sound: true,
            gridSize: 4,
            theme: 'classic'
        };
        this.gamesPlayed = parseInt(localStorage.getItem('gamesPlayed') || '0');
        this.loadSettings();
        this.updateMenuStats();
    }
    
    loadSettings() {
        const saved = localStorage.getItem('2048-settings');
        if (saved) {
            this.settings = JSON.parse(saved);
        }
    }
    
    updateMenuStats() {
        const bestScore = localStorage.getItem('best2048') || '0';
        document.getElementById('menu-best').textContent = bestScore;
        document.getElementById('games-played').textContent = this.gamesPlayed;
    }
    
    startGame() {
        document.getElementById('main-menu').style.display = 'none';
        document.getElementById('game-wrapper').style.display = 'block';
        
        if (!this.game) {
            this.game = new Game2048(this.soundManager);
            this.game.applySettings(this.settings);
        } else {
            this.game.restart();
        }
        
        this.gamesPlayed++;
        localStorage.setItem('gamesPlayed', this.gamesPlayed.toString());
        this.updateMenuStats();
    }
    
    backToMenu() {
        document.getElementById('game-wrapper').style.display = 'none';
        document.getElementById('main-menu').style.display = 'flex';
    }
    
    showSettings() {
        document.getElementById('settings-panel').style.display = 'flex';
        
        document.getElementById('sound-toggle').checked = this.settings.sound;
        document.getElementById('grid-size').value = this.settings.gridSize;
        document.getElementById('theme-select').value = this.settings.theme;
    }
    
    closeSettings() {
        document.getElementById('settings-panel').style.display = 'none';
    }
    
    saveSettingsData() {
        this.settings.sound = document.getElementById('sound-toggle').checked;
        this.settings.gridSize = parseInt(document.getElementById('grid-size').value);
        this.settings.theme = document.getElementById('theme-select').value;
        
        this.soundManager.toggle(this.settings.sound);
        
        localStorage.setItem('2048-settings', JSON.stringify(this.settings));
        this.closeSettings();
        
        if (this.game) {
            this.game.applySettings(this.settings);
        }
    }
    
    showInfo() {
        document.getElementById('info-panel').style.display = 'flex';
    }
    
    closeInfo() {
        document.getElementById('info-panel').style.display = 'none';
    }
}

class Game2048 {
    constructor(soundManager) {
        this.size = 4;
        this.grid = [];
        this.tiles = new Map();
        this.score = 0;
        this.best = localStorage.getItem('best2048') || 0;
        this.tileContainer = document.getElementById('tile-container');
        this.scoreElement = document.getElementById('score');
        this.bestElement = document.getElementById('best');
        this.messageContainer = document.getElementById('game-message');
        this.soundManager = soundManager;
        this.settings = {
            sound: true,
            gridSize: 4,
            theme: 'classic'
        };
        
        this.init();
        this.setupEventListeners();
    }
    
    loadSettings() {
        const saved = localStorage.getItem('2048-settings');
        if (saved) {
            this.settings = JSON.parse(saved);
            this.size = this.settings.gridSize;
        }
    }
    
    applySettings(newSettings) {
        this.settings = newSettings;
        this.size = newSettings.gridSize;
        
        // Apply theme
        document.body.className = newSettings.theme;
        
        // Apply animation settings to existing tiles
        const tiles = document.querySelectorAll('.tile');
        tiles.forEach(tile => {
            if (newSettings.animations) {
                tile.style.transition = 'all 0.15s ease-in-out';
            } else {
                tile.style.transition = 'none';
            }
        });
        
        this.restart();
    }
    
    init() {
        this.grid = Array(this.size).fill().map(() => Array(this.size).fill(0));
        this.score = 0;
        this.updateScore();
        this.addRandomTile();
        this.addRandomTile();
        this.updateDisplay();
        this.hideMessage();
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                this.handleMove(e.key);
            }
        });
        
        let touchStartX = 0;
        let touchStartY = 0;
        
        document.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        });
        
        document.addEventListener('touchend', (e) => {
            if (!touchStartX || !touchStartY) return;
            
            let touchEndX = e.changedTouches[0].clientX;
            let touchEndY = e.changedTouches[0].clientY;
            
            let dx = touchEndX - touchStartX;
            let dy = touchEndY - touchStartY;
            
            if (Math.abs(dx) > Math.abs(dy)) {
                if (dx > 0) {
                    this.handleMove('ArrowRight');
                } else {
                    this.handleMove('ArrowLeft');
                }
            } else {
                if (dy > 0) {
                    this.handleMove('ArrowDown');
                } else {
                    this.handleMove('ArrowUp');
                }
            }
            
            touchStartX = 0;
            touchStartY = 0;
        });
    }
    
    handleMove(direction) {
        const previousGrid = this.grid.map(row => [...row]);
        let moved = false;
        
        switch(direction) {
            case 'ArrowLeft':
                moved = this.moveLeft();
                break;
            case 'ArrowRight':
                moved = this.moveRight();
                break;
            case 'ArrowUp':
                moved = this.moveUp();
                break;
            case 'ArrowDown':
                moved = this.moveDown();
                break;
        }
        
        if (moved) {
            this.soundManager.playMove();
            this.animateTiles(previousGrid);
            setTimeout(() => {
                this.addRandomTile();
                this.updateDisplay();
                this.updateScore();
                
                if (this.checkWin()) {
                    this.soundManager.playWin();
                    this.showMessage('You win!', 'game-won');
                } else if (this.checkGameOver()) {
                    this.soundManager.playGameOver();
                    this.showMessage('Game over!', 'game-over');
                }
            }, 150);
        }
    }
    
    moveLeft() {
        let moved = false;
        for (let row = 0; row < this.size; row++) {
            const newRow = this.slideAndMerge(this.grid[row]);
            if (newRow.toString() !== this.grid[row].toString()) {
                moved = true;
                this.grid[row] = newRow;
            }
        }
        return moved;
    }
    
    moveRight() {
        let moved = false;
        for (let row = 0; row < this.size; row++) {
            const reversed = [...this.grid[row]].reverse();
            const newRow = this.slideAndMerge(reversed).reverse();
            if (newRow.toString() !== this.grid[row].toString()) {
                moved = true;
                this.grid[row] = newRow;
            }
        }
        return moved;
    }
    
    moveUp() {
        let moved = false;
        for (let col = 0; col < this.size; col++) {
            const column = [];
            for (let row = 0; row < this.size; row++) {
                column.push(this.grid[row][col]);
            }
            const newColumn = this.slideAndMerge(column);
            if (newColumn.toString() !== column.toString()) {
                moved = true;
                for (let row = 0; row < this.size; row++) {
                    this.grid[row][col] = newColumn[row];
                }
            }
        }
        return moved;
    }
    
    moveDown() {
        let moved = false;
        for (let col = 0; col < this.size; col++) {
            const column = [];
            for (let row = 0; row < this.size; row++) {
                column.push(this.grid[row][col]);
            }
            const reversed = [...column].reverse();
            const newColumn = this.slideAndMerge(reversed).reverse();
            if (newColumn.toString() !== column.toString()) {
                moved = true;
                for (let row = 0; row < this.size; row++) {
                    this.grid[row][col] = newColumn[row];
                }
            }
        }
        return moved;
    }
    
    slideAndMerge(row) {
        let newRow = row.filter(cell => cell !== 0);
        
        for (let i = 0; i < newRow.length - 1; i++) {
            if (newRow[i] === newRow[i + 1]) {
                newRow[i] *= 2;
                this.score += newRow[i];
                this.soundManager.playMerge();
                newRow.splice(i + 1, 1);
            }
        }
        
        while (newRow.length < this.size) {
            newRow.push(0);
        }
        
        return newRow;
    }
    
    addRandomTile() {
        const emptyCells = [];
        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size; col++) {
                if (this.grid[row][col] === 0) {
                    emptyCells.push({row, col});
                }
            }
        }
        
        if (emptyCells.length > 0) {
            const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            this.grid[randomCell.row][randomCell.col] = Math.random() < 0.9 ? 2 : 4;
        }
    }
    
    updateDisplay() {
        this.tileContainer.innerHTML = '';
        this.tiles.clear();
        
        // Update grid container size based on grid size
        this.updateGridSize();
        
        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size; col++) {
                if (this.grid[row][col] !== 0) {
                    const tile = document.createElement('div');
                    const tileId = `${row}-${col}`;
                    tile.className = `tile tile-${this.grid[row][col]}`;
                    tile.textContent = this.grid[row][col];
                    
                    const tileSize = this.getTileSize();
                    const gap = this.getGapSize();
                    tile.style.left = `${col * (tileSize + gap)}px`;
                    tile.style.top = `${row * (tileSize + gap)}px`;
                    tile.style.width = `${tileSize}px`;
                    tile.style.height = `${tileSize}px`;
                    tile.style.lineHeight = `${tileSize}px`;
                    tile.style.fontSize = this.getFontSize(tileSize);
                    
                    tile.dataset.value = this.grid[row][col];
                    tile.dataset.row = row;
                    tile.dataset.col = col;
                    this.tileContainer.appendChild(tile);
                    this.tiles.set(tileId, tile);
                }
            }
        }
    }
    
    updateGridSize() {
        const gameContainer = document.querySelector('.game-container');
        const gridContainer = document.querySelector('.grid-container');
        const tileSize = this.getTileSize();
        const gap = this.getGapSize();
        const containerSize = this.size * tileSize + (this.size - 1) * gap + 30; // 30px padding
        
        gameContainer.style.width = `${containerSize}px`;
        gameContainer.style.height = `${containerSize}px`;
        
        // Update grid cells
        gridContainer.innerHTML = '';
        for (let row = 0; row < this.size; row++) {
            const gridRow = document.createElement('div');
            gridRow.className = 'grid-row';
            gridRow.style.marginBottom = `${gap}px`;
            
            for (let col = 0; col < this.size; col++) {
                const gridCell = document.createElement('div');
                gridCell.className = 'grid-cell';
                gridCell.style.width = `${tileSize}px`;
                gridCell.style.height = `${tileSize}px`;
                gridCell.style.marginRight = `${gap}px`;
                
                if (col === this.size - 1) {
                    gridCell.style.marginRight = '0';
                }
                
                gridRow.appendChild(gridCell);
            }
            
            if (row === this.size - 1) {
                gridRow.style.marginBottom = '0';
            }
            
            gridContainer.appendChild(gridRow);
        }
    }
    
    getTileSize() {
        switch(this.size) {
            case 3: return 140;
            case 4: return 106.25;
            case 5: return 85;
            default: return 106.25;
        }
    }
    
    getGapSize() {
        switch(this.size) {
            case 3: return 15;
            case 4: return 15;
            case 5: return 12;
            default: return 15;
        }
    }
    
    getFontSize(tileSize) {
        if (tileSize >= 140) return '70px';
        if (tileSize >= 106) return '55px';
        if (tileSize >= 85) return '45px';
        return '35px';
    }
    
    animateTiles(previousGrid) {
        const newTiles = new Map();
        const mergedTiles = new Set();
        
        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size; col++) {
                if (this.grid[row][col] !== 0) {
                    const tileId = `${row}-${col}`;
                    const value = this.grid[row][col];
                    
                    let existingTile = null;
                    let foundMatches = [];
                    
                    for (let prevRow = 0; prevRow < this.size; prevRow++) {
                        for (let prevCol = 0; prevCol < this.size; prevCol++) {
                            if (previousGrid[prevRow][prevCol] === value) {
                                const prevTileId = `${prevRow}-${prevCol}`;
                                const tile = this.tiles.get(prevTileId);
                                
                                if (tile && !newTiles.has(prevTileId)) {
                                    foundMatches.push({tile, prevRow, prevCol, prevTileId});
                                }
                            }
                        }
                    }
                    
                    if (foundMatches.length > 0) {
                        existingTile = foundMatches[0].tile;
                        const {prevRow, prevCol, prevTileId} = foundMatches[0];
                        newTiles.set(prevTileId, existingTile);
                        
                        if (prevRow !== row || prevCol !== col) {
                            const tileSize = this.getTileSize();
                            const gap = this.getGapSize();
                            existingTile.style.left = `${col * (tileSize + gap)}px`;
                            existingTile.style.top = `${row * (tileSize + gap)}px`;
                            existingTile.dataset.row = row;
                            existingTile.dataset.col = col;
                        }
                        
                        if (foundMatches.length > 1) {
                            foundMatches.slice(1).forEach(({tile}) => {
                                tile.remove();
                            });
                            existingTile.className = `tile tile-${value} tile-merged-new`;
                            setTimeout(() => {
                                existingTile.className = `tile tile-${value}`;
                            }, 300);
                        }
                        
                        foundMatches.forEach(({prevRow, prevCol}) => {
                            previousGrid[prevRow][prevCol] = 0;
                        });
                    }
                    
                    if (!existingTile) {
                        const tile = document.createElement('div');
                        tile.className = `tile tile-${value} tile-new`;
                        tile.textContent = value;
                        
                        const tileSize = this.getTileSize();
                        const gap = this.getGapSize();
                        tile.style.left = `${col * (tileSize + gap)}px`;
                        tile.style.top = `${row * (tileSize + gap)}px`;
                        tile.style.width = `${tileSize}px`;
                        tile.style.height = `${tileSize}px`;
                        tile.style.lineHeight = `${tileSize}px`;
                        tile.style.fontSize = this.getFontSize(tileSize);
                        
                        tile.dataset.value = value;
                        tile.dataset.row = row;
                        tile.dataset.col = col;
                        this.tileContainer.appendChild(tile);
                        newTiles.set(tileId, tile);
                        
                        setTimeout(() => {
                            tile.className = `tile tile-${value}`;
                        }, 200);
                    }
                }
            }
        }
        
        this.tiles = newTiles;
    }
    
    updateScore() {
        this.scoreElement.textContent = this.score;
        if (this.score > this.best) {
            this.best = this.score;
            this.bestElement.textContent = this.best;
            localStorage.setItem('best2048', this.best);
        }
        this.bestElement.textContent = this.best;
    }
    
    checkWin() {
        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size; col++) {
                if (this.grid[row][col] === 2048) {
                    return true;
                }
            }
        }
        return false;
    }
    
    checkGameOver() {
        for (let row = 0; row < this.size; row++) {
            for (let col = 0; col < this.size; col++) {
                if (this.grid[row][col] === 0) {
                    return false;
                }
                
                if (col < this.size - 1 && this.grid[row][col] === this.grid[row][col + 1]) {
                    return false;
                }
                
                if (row < this.size - 1 && this.grid[row][col] === this.grid[row + 1][col]) {
                    return false;
                }
            }
        }
        return true;
    }
    
    showMessage(text, className) {
        this.messageContainer.querySelector('p').textContent = text;
        this.messageContainer.className = `game-message ${className}`;
        this.messageContainer.style.display = 'block';
    }
    
    hideMessage() {
        this.messageContainer.style.display = 'none';
    }
    
    restart() {
        this.init();
    }
}

const gameManager = new GameManager();
