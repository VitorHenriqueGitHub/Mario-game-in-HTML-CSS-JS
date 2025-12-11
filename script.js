class MarioGame {
    constructor() {
        // Elementos do DOM
        this.gameBoard = document.getElementById('gameBoard');
        this.startScreen = document.querySelector('.start-screen');
        this.gameOverScreen = document.getElementById('gameOverScreen');
        this.pauseScreen = document.getElementById('pauseScreen');
        this.mario = document.getElementById('mario');
        
        // Elementos de pontuação
        this.scoreElement = document.getElementById('score');
        this.coinsElement = document.getElementById('coins');
        this.livesElement = document.getElementById('lives');
        this.speedElement = document.getElementById('speed');
        this.bestScoreElement = document.getElementById('bestScore');
        this.finalScoreElement = document.getElementById('finalScore');
        this.finalCoinsElement = document.getElementById('finalCoins');
        this.finalBestScoreElement = document.getElementById('finalBestScore');
        this.finalTimeElement = document.getElementById('finalTime');
        
        // Botões
        this.startBtn = document.getElementById('startBtn');
        this.restartBtn = document.getElementById('restartBtn');
        
        // Sons
        this.sounds = {
            jump: document.getElementById('jumpSound'),
            coin: document.getElementById('coinSound'),
            hit: document.getElementById('hitSound'),
            gameOver: document.getElementById('gameOverSound')
        };
        
        // Estado do jogo
        this.state = {
            score: 0,
            coins: 0,
            lives: 3,
            bestScore: localStorage.getItem('marioBestScore') || 0,
            isPlaying: false,
            isPaused: false,
            isGameOver: false,
            gameSpeed: 1.0,
            pipes: [],
            coinsList: [],
            startTime: 0,
            elapsedTime: 0,
            lastPipeTime: 0,
            lastCoinTime: 0,
            pipeInterval: 2000,
            coinInterval: 2500,
            isJumping: false,
            isCrouching: false,
            marioX: 100, // Posição X do Mario
            marioY: 0    // Posição Y do Mario
        };
        
        this.init();
    }
    
    init() {
        // Configurar pontuação máxima
        this.bestScoreElement.textContent = this.state.bestScore;
        
        // Event Listeners
        this.startBtn.addEventListener('click', () => this.startGame());
        this.restartBtn.addEventListener('click', () => this.restartGame());
        
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
        
        // Pular com espaço também na tela inicial
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && !this.state.isPlaying && !this.state.isGameOver) {
                this.startGame();
            }
        });
        
        // Iniciar loop do jogo
        this.gameLoop();
    }
    
    startGame() {
        console.log("Iniciando jogo...");
        
        // Esconder todas as telas primeiro
        this.startScreen.style.display = 'none';
        this.gameOverScreen.style.display = 'none';
        this.pauseScreen.style.display = 'none';
        
        // Mostrar o game board
        this.gameBoard.style.display = 'block';
        
        // Resetar estado
        this.state = {
            ...this.state,
            score: 0,
            coins: 0,
            lives: 3,
            isPlaying: true,
            isPaused: false,
            isGameOver: false,
            gameSpeed: 1.0,
            startTime: Date.now(),
            elapsedTime: 0,
            pipes: [],
            coinsList: [],
            lastPipeTime: Date.now(),
            lastCoinTime: Date.now(),
            isJumping: false,
            isCrouching: false,
            marioX: 100, // Posição inicial X
            marioY: 0    // Posição inicial Y
        };
        
        // Resetar Mario
        this.mario.classList.remove('jump', 'crouch', 'damage', 'mario-dead');
        this.mario.style.bottom = '0px';
        this.mario.style.left = '100px';
        this.mario.src = 'mario.gif';
        this.mario.style.width = '150px';
        this.mario.style.height = '';
        this.mario.style.opacity = '1';
        
        // Atualizar UI
        this.updateUI();
        
        // Limpar obstáculos anteriores
        this.clearAllElements();
    }
    
    clearAllElements() {
        // Limpar todos os elementos do jogo
        const obstacles = document.querySelector('.obstacles-container');
        const coins = document.querySelector('.coins-container');
        const particles = document.querySelector('.particles-container');
        
        if (obstacles) obstacles.innerHTML = '';
        if (coins) coins.innerHTML = '';
        if (particles) particles.innerHTML = '';
    }
    
    gameLoop() {
        if (this.state.isPlaying && !this.state.isPaused && !this.state.isGameOver) {
            const currentTime = Date.now();
            
            // Atualizar tempo decorrido
            this.state.elapsedTime = Math.floor((currentTime - this.state.startTime) / 1000);
            
            // Gerar novos pipes com padrão melhorado
            this.generatePipes(currentTime);
            
            // Gerar novas moedas
            this.generateCoins(currentTime);
            
            // Atualizar posição dos elementos
            this.updateElements();
            
            // Verificar colisões
            this.checkCollisions();
            
            // Aumentar pontuação com o tempo
            this.state.score += Math.floor(this.state.gameSpeed * 2);
            this.updateUI();
            
            // Aumentar dificuldade gradualmente
            this.increaseDifficulty();
        }
        
        // Continuar o loop
        requestAnimationFrame(() => this.gameLoop());
    }
    
    generatePipes(currentTime) {
        // Verificar se já passou tempo suficiente desde o último pipe
        const timeSinceLastPipe = currentTime - this.state.lastPipeTime;
        const dynamicInterval = this.state.pipeInterval / this.state.gameSpeed;
        
        // Só gerar novo pipe se passou tempo suficiente
        if (timeSinceLastPipe < dynamicInterval) {
            return;
        }
        
        // Verificar se já tem pipes demais na tela
        if (this.state.pipes.length >= 3) {
            return;
        }
        
        // Garantir distância mínima entre pipes
        if (this.state.pipes.length > 0) {
            // Encontrar o pipe mais recente
            let mostRecentPipe = this.state.pipes[this.state.pipes.length - 1];
            
            // Calcular a distância entre o último pipe e a borda direita
            const minDistance = 450; // Distância mínima em pixels
            if (mostRecentPipe.right < minDistance) {
                return; // Esperar mais
            }
        }
        
        this.createPipe();
        this.state.lastPipeTime = currentTime;
    }
    
    generateCoins(currentTime) {
        if (currentTime - this.state.lastCoinTime > this.state.coinInterval) {
            const coinCount = Math.floor(Math.random() * 2) + 1; // 1-2 moedas
            
            for (let i = 0; i < coinCount; i++) {
                setTimeout(() => {
                    if (this.state.isPlaying && !this.state.isPaused) {
                        this.createCoin();
                    }
                }, i * 200);
            }
            
            this.state.lastCoinTime = currentTime;
        }
    }
    
    createPipe() {
        const pipe = document.createElement('img');
        pipe.src = 'pipe.png';
        pipe.className = 'pipe';
        pipe.style.right = '-80px';
        
        // Tipos aleatórios de pipes - mais chances de pipes baixos
        const types = [
            { class: '', height: 80, weight: 40 },        // normal: 40%
            { class: 'tall', height: 100, weight: 20 },   // alto: 20%
            { class: 'short', height: 70, weight: 35 },   // baixo: 35%
            { class: 'very-tall', height: 120, weight: 5 } // muito alto: 5%
        ];
        
        // Selecionar tipo baseado em peso
        const totalWeight = types.reduce((sum, type) => sum + type.weight, 0);
        let randomWeight = Math.random() * totalWeight;
        let selectedType = types[0];
        
        for (const type of types) {
            randomWeight -= type.weight;
            if (randomWeight <= 0) {
                selectedType = type;
                break;
            }
        }
        
        if (selectedType.class) {
            pipe.classList.add(selectedType.class);
        }
        
        pipe.style.height = `${selectedType.height}px`;
        
        // Posição vertical aleatória (para pipes baixos)
        if (selectedType.class === 'short') {
            const verticalOffset = Math.random() * 10;
            pipe.style.bottom = `${verticalOffset}px`;
        }
        
        document.querySelector('.obstacles-container').appendChild(pipe);
        
        this.state.pipes.push({
            element: pipe,
            right: -80,
            width: 80,
            height: selectedType.height,
            passed: false,
            type: selectedType.class
        });
    }
    
    createCoin() {
        const coin = document.createElement('div');
        coin.className = 'coin';
        coin.style.right = '-35px';
        
        // Posição vertical aleatória
        const verticalPosition = Math.random() * 150 + 80;
        coin.style.bottom = `${verticalPosition}px`;
        
        document.querySelector('.coins-container').appendChild(coin);
        
        this.state.coinsList.push({
            element: coin,
            right: -35,
            width: 35,
            height: 35
        });
    }
    
    updateElements() {
        // Atualizar pipes
        this.state.pipes = this.state.pipes.filter(pipe => {
            pipe.right += 6 * this.state.gameSpeed;
            pipe.element.style.right = `${pipe.right}px`;
            
            // Marcar como passado
            if (!pipe.passed && pipe.right > 350) {
                pipe.passed = true;
                let bonus = 50;
                if (pipe.type === 'tall') bonus = 100;
                if (pipe.type === 'very-tall') bonus = 150;
                this.state.score += bonus;
            }
            
            // Remover se saiu da tela
            if (pipe.right > this.gameBoard.offsetWidth + 100) {
                pipe.element.remove();
                return false;
            }
            
            return true;
        });
        
        // Atualizar moedas
        this.state.coinsList = this.state.coinsList.filter(coin => {
            coin.right += 5 * this.state.gameSpeed;
            coin.element.style.right = `${coin.right}px`;
            
            if (coin.right > this.gameBoard.offsetWidth + 100) {
                coin.element.remove();
                return false;
            }
            
            return true;
        });
        
        // Atualizar posição do Mario (ajuste pós-pulo)
        if (this.state.marioX > 300) {
            // Se o Mario avançou muito, trazê-lo de volta gradualmente
            this.state.marioX = Math.max(100, this.state.marioX - 0.5);
            this.mario.style.left = `${this.state.marioX}px`;
        }
    }
    
    checkCollisions() {
        if (!this.state.isPlaying || this.state.isPaused || this.state.isGameOver) return;

        const marioRect = this.mario.getBoundingClientRect();
        const isJumping = this.mario.classList.contains('jump');

        // Verificar colisão com pipes
        for (let i = 0; i < this.state.pipes.length; i++) {
            const pipe = this.state.pipes[i];
            const pipeRect = pipe.element.getBoundingClientRect();

            // Verificar sobreposição
            const horizontalOverlap = 
                marioRect.right > pipeRect.left + 20 && 
                marioRect.left < pipeRect.right - 20;

            const verticalOverlap = 
                marioRect.bottom > pipeRect.top + 10 &&
                marioRect.top < pipeRect.bottom - 10;

            // Se Mario está pulando, verificar se está alto o suficiente
            if (horizontalOverlap && verticalOverlap) {
                // Verificar altura do pulo
                const marioBottom = parseInt(window.getComputedStyle(this.mario).bottom);
                const requiredHeight = pipe.height - 40;
                
                if (isJumping && marioBottom > requiredHeight) {
                    // Não colide - está pulando alto o suficiente
                    continue;
                }
                
                // Caso contrário, colide
                this.takeDamage();
                pipe.element.remove();
                this.state.pipes.splice(i, 1);
                break;
            }
        }

        // Verificar colisão com moedas
        for (let i = 0; i < this.state.coinsList.length; i++) {
            const coin = this.state.coinsList[i];
            const coinRect = coin.element.getBoundingClientRect();

            if (this.isColliding(marioRect, coinRect)) {
                this.collectCoin(coin);
                this.state.coinsList.splice(i, 1);
                break;
            }
        }
    }
    
    isColliding(rect1, rect2) {
        return !(
            rect1.right < rect2.left ||
            rect1.left > rect2.right ||
            rect1.bottom < rect2.top ||
            rect1.top > rect2.bottom
        );
    }
    
    jump() {
        if (!this.state.isPlaying || this.state.isPaused || this.state.isGameOver) {
            return;
        }

        if (this.mario.classList.contains('jump')) {
            return;
        }

        this.mario.classList.add('jump');
        this.state.isJumping = true;
        
        // Atualizar posição do Mario após o pulo
        setTimeout(() => {
            // O pulo move o Mario para 300px à frente
            this.state.marioX = 300;
            this.mario.style.left = '300px';
        }, 400); // Metade da animação

        // Tocar som de pulo
        if (this.sounds.jump) {
            this.sounds.jump.currentTime = 0;
            this.sounds.jump.play().catch(e => console.log("Audio error:", e));
        }

        // Remover classe de pulo após animação
        setTimeout(() => {
            this.mario.classList.remove('jump');
            this.state.isJumping = false;
        }, 800); // Tempo deve ser igual à duração da animação CSS
    }
    
    crouch(isCrouching) {
        if (!this.state.isPlaying || this.state.isPaused || this.state.isGameOver) {
            return;
        }

        if (isCrouching && !this.state.isCrouching) {
            this.mario.classList.add('crouch');
            this.mario.style.height = '100px';
            this.state.isCrouching = true;
        } else if (!isCrouching && this.state.isCrouching) {
            this.mario.classList.remove('crouch');
            this.mario.style.height = '';
            this.state.isCrouching = false;
        }
    }
    
    collectCoin(coin) {
        this.state.coins++;
        this.state.score += 100;

        // Efeito visual
        this.createCoinParticles(coin.element);

        // Tocar som
        if (this.sounds.coin) {
            this.sounds.coin.currentTime = 0;
            this.sounds.coin.play().catch(e => console.log("Audio error:", e));
        }

        // Remover moeda
        coin.element.remove();
        this.updateUI();
    }
    
    createCoinParticles(coinElement) {
        const rect = coinElement.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.className = 'coin-particle';

            const angle = (i / 8) * Math.PI * 2;
            const distance = 25 + Math.random() * 15;
            const tx = Math.cos(angle) * distance;
            const ty = Math.sin(angle) * distance;

            particle.style.setProperty('--tx', `${tx}px`);
            particle.style.setProperty('--ty', `${ty}px`);
            particle.style.left = `${centerX}px`;
            particle.style.top = `${centerY}px`;

            document.querySelector('.particles-container').appendChild(particle);
            setTimeout(() => {
                if (particle.parentNode) {
                    particle.remove();
                }
            }, 1000);
        }
    }
    
    takeDamage() {
        this.state.lives--;

        // Efeito visual de dano
        this.mario.classList.add('damage');

        // Tocar som de dano
        if (this.sounds.hit) {
            this.sounds.hit.currentTime = 0;
            this.sounds.hit.play().catch(e => console.log("Audio error:", e));
        }

        // Remover efeito de dano
        setTimeout(() => {
            if (this.state.isPlaying) {
                this.mario.classList.remove('damage');
            }
        }, 500);

        if (this.state.lives <= 0) {
            this.gameOver();
        }

        this.updateUI();
    }
    
    gameOver() {
        console.log("Game Over chamado");
        this.state.isPlaying = false;
        this.state.isGameOver = true;

        // Atualizar recorde
        if (this.state.score > this.state.bestScore) {
            this.state.bestScore = this.state.score;
            localStorage.setItem('marioBestScore', this.state.bestScore);
        }

        // Animação do Mario morrendo
        this.mario.classList.add('mario-dead');
        setTimeout(() => {
            this.mario.src = 'game-over.png';
            this.mario.style.width = '120px';
        }, 300);

        // Atualizar tela de game over
        this.finalScoreElement.textContent = this.state.score;
        this.finalCoinsElement.textContent = this.state.coins;
        this.finalBestScoreElement.textContent = this.state.bestScore;
        this.finalTimeElement.textContent = this.state.elapsedTime;

        // Tocar som de game over
        if (this.sounds.gameOver) {
            this.sounds.gameOver.currentTime = 0;
            this.sounds.gameOver.play().catch(e => console.log("Audio error:", e));
        }

        // Mostrar tela de game over após um breve delay
        setTimeout(() => {
            console.log("Mostrando tela de Game Over");
            this.gameBoard.style.display = 'none'; // Esconder o game board
            this.gameOverScreen.style.display = 'flex'; // Mostrar a tela de game over
        }, 800);
    }
    
    updateUI() {
        this.scoreElement.textContent = this.state.score;
        this.coinsElement.textContent = this.state.coins;
        this.livesElement.textContent = this.state.lives;
        this.speedElement.textContent = this.state.gameSpeed.toFixed(1);
        this.bestScoreElement.textContent = this.state.bestScore;
    }
    
    increaseDifficulty() {
        // Aumentar velocidade gradualmente
        if (this.state.score > 0 && this.state.score % 1000 === 0) {
            this.state.gameSpeed = Math.min(this.state.gameSpeed + 0.1, 2.5);
            this.state.pipeInterval = Math.max(1400, 2000 - (this.state.gameSpeed * 200));
        }
    }
    
    handleKeyDown(e) {
        switch(e.code) {
            case 'Space':
                e.preventDefault();
                if (this.state.isGameOver) {
                    this.restartGame();
                } else if (this.state.isPlaying) {
                    this.jump();
                } else if (!this.state.isPlaying && !this.state.isGameOver) {
                    this.startGame();
                }
                break;
                
            case 'ArrowDown':
                e.preventDefault();
                this.crouch(true);
                break;
                
            case 'KeyP':
                if (this.state.isPlaying && !this.state.isGameOver) {
                    this.togglePause();
                }
                break;
                
            case 'KeyR':
                this.restartGame();
                break;
        }
    }
    
    handleKeyUp(e) {
        if (e.code === 'ArrowDown') {
            this.crouch(false);
        }
    }
    
    togglePause() {
        this.state.isPaused = !this.state.isPaused;
        this.pauseScreen.style.display = this.state.isPaused ? 'flex' : 'none';
    }
    
    restartGame() {
        console.log("Reiniciando jogo...");

        // Esconder todas as telas
        this.gameOverScreen.style.display = 'none';
        this.pauseScreen.style.display = 'none';

        // Limpar elementos do jogo
        this.clearAllElements();

        // Iniciar novo jogo
        this.startGame();
    }
}

// Inicializar o jogo quando a página carregar
window.addEventListener('DOMContentLoaded', () => {
    window.marioGame = new MarioGame();
});

// Adicionar suporte para clique/touch para pular
document.addEventListener('click', (e) => {
    // Só pular se não for clique em botão
    if (!e.target.closest('button') && 
        window.marioGame && 
        window.marioGame.state.isPlaying && 
        !window.marioGame.state.isPaused) {
        window.marioGame.jump();
    }
});