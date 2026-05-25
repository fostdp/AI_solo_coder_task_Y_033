
class BeeDanceGame {
    constructor() {
        this.hiveCanvas = document.getElementById('hiveCanvas');
        this.hiveCtx = this.hiveCanvas.getContext('2d');
        this.mapCanvas = document.getElementById('mapCanvas');
        this.mapCtx = this.mapCanvas.getContext('2d');
        
        this.score = 0;
        this.round = 1;
        this.playerGuess = null;
        this.realNectarSource = null;
        this.isDancing = false;
        this.gamePhase = 'dancing';
        this.apiUrl = 'http://localhost:3000/api';
        
        this.danceModule = new BeeDance();
        this.currentDanceParams = null;
        
        this.hive = {
            x: 250,
            y: 200,
            radius: 60
        };
        
        this.mapHive = {
            x: 250,
            y: 200
        };
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.generateNectarSource();
        this.startDance();
        this.gameLoop();
    }
    
    setupEventListeners() {
        this.mapCanvas.addEventListener('click', (e) => this.handleMapClick(e));
        document.getElementById('markBtn').addEventListener('click', () => this.enableMarking());
        document.getElementById('confirmBtn').addEventListener('click', () => this.confirmGuess());
        document.getElementById('nextBtn').addEventListener('click', () => this.nextRound());
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('speciesSelect').addEventListener('change', (e) => this.handleSpeciesChange(e));
    }
    
    handleSpeciesChange(e) {
        const speciesKey = e.target.value;
        this.danceModule.setSpecies(speciesKey);
        this.generateNectarSource();
        this.startDance();
    }
    
    getSimulatedTime() {
        const hours = 6 + Math.random() * 12;
        return hours;
    }
    
    calculateSunAngle(hours) {
        const normalizedTime = (hours - 6) / 12;
        return (normalizedTime - 0.5) * Math.PI;
    }
    
    async generateNectarSource() {
        this.currentTime = this.getSimulatedTime();
        this.sunAngle = this.calculateSunAngle(this.currentTime);
        
        const distance = Math.random() * 180 + 20;
        const angle = Math.random() * Math.PI * 2;
        
        this.realNectarSource = {
            x: this.mapHive.x + Math.cos(angle) * distance,
            y: this.mapHive.y + Math.sin(angle) * distance,
            distance: distance,
            angle: angle
        };
        
        const relativeX = this.realNectarSource.x - this.mapHive.x;
        const relativeY = this.realNectarSource.y - this.mapHive.y;
        
        this.currentDanceParams = this.danceModule.encodeDanceFromCartesian(
            relativeX, relativeY, 0, 0, this.sunAngle, this.currentTime
        );
        
        const species = this.danceModule.getCurrentSpecies();
        const timeText = Math.floor(this.currentTime) + ':' + String(Math.floor((this.currentTime % 1) * 60)).padStart(2, '0');
        
        document.getElementById('danceHint').textContent = 
            `${species.name}正在跳${this.currentDanceParams.typeName}！当前时间 ${timeText}`;
        
        try {
            await fetch(`${this.apiUrl}/nectar`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...this.realNectarSource,
                    round: this.round,
                    currentTime: this.currentTime,
                    danceParams: this.currentDanceParams
                })
            });
        } catch (e) {
            console.log('后端未连接，使用本地模式');
        }
    }
    
    startDance() {
        this.isDancing = true;
        this.bee = {
            x: this.hive.x,
            y: this.hive.y,
            angle: 0,
            progress: 0,
            loopIndex: 0
        };
        this.danceSequence = this.danceModule.generateDanceSequence(this.currentDanceParams);
    }
    
    enableMarking() {
        if (this.gamePhase === 'dancing') {
            this.gamePhase = 'marking';
            document.getElementById('danceHint').textContent = '在地图上点击标记你猜测的蜜源位置！';
        }
    }
    
    handleMapClick(e) {
        if (this.gamePhase !== 'marking') return;
        
        const rect = this.mapCanvas.getBoundingClientRect();
        this.playerGuess = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }
    
    async confirmGuess() {
        if (!this.playerGuess) {
            alert('请先在地图上标记位置！');
            return;
        }
        
        this.gamePhase = 'result';
        this.isDancing = false;
        
        const guessRelativeX = this.playerGuess.x - this.mapHive.x;
        const guessRelativeY = this.playerGuess.y - this.mapHive.y;
        
        const decodedGuess = this.danceModule.decodeDance(this.currentDanceParams, this.sunAngle);
        const decodedX = this.mapHive.x + decodedGuess.cartesian.x;
        const decodedY = this.mapHive.y + decodedGuess.cartesian.y;
        
        const dx = this.realNectarSource.x - this.playerGuess.x;
        const dy = this.realNectarSource.y - this.playerGuess.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        
        let roundScore = 0;
        let message = '';
        
        if (distance < 20) {
            roundScore = 100;
            message = '完美！你准确地找到了蜜源位置！';
        } else if (distance < 50) {
            roundScore = 80;
            message = '非常接近！你的观察能力很棒！';
        } else if (distance < 100) {
            roundScore = 50;
            message = '还不错，继续观察舞蹈的细节！';
        } else if (distance < 150) {
            roundScore = 20;
            message = '有点远了，注意舞蹈角度和速度的关系。';
        } else {
            roundScore = 0;
            message = '差得比较远，再仔细学习蜜蜂舞蹈吧！';
        }
        
        this.score += roundScore;
        this.updateUI();
        
        const idempotencyKey = this.generateIdempotencyKey(this.round, this.playerGuess);
        
        const deviation = {
            dx,
            dy,
            distance,
            angle,
            angleDegrees: angle * 180 / Math.PI,
            direction: this.getDirectionName(angle)
        };
        
        try {
            const response = await fetch(`${this.apiUrl}/record`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Idempotency-Key': idempotencyKey
                },
                body: JSON.stringify({
                    round: this.round,
                    score: roundScore,
                    distance: distance,
                    playerGuess: this.playerGuess,
                    realNectar: this.realNectarSource,
                    danceType: this.currentDanceParams.type,
                    species: this.danceModule.getCurrentSpecies().key,
                    decodedPosition: { x: decodedX, y: decodedY },
                    confidence: decodedGuess.confidence,
                    deviation: deviation
                })
            });
            
            const result = await response.json();
            if (result.fromCache) {
                console.log('幂等性校验生效，返回缓存结果:', result.message);
            }
        } catch (e) {
            console.log('后端未连接，记录未保存');
        }
        
        this.showResult(message, roundScore, distance, deviation);
    }
    
    generateIdempotencyKey(round, guess) {
        const timestamp = new Date().toISOString().split('T')[0];
        const key = `bee_dance_round_${round}_${guess.x.toFixed(2)}_${guess.y.toFixed(2)}_${timestamp}`;
        return btoa(key).replace(/[^a-zA-Z0-9]/g, '');
    }
    
    getDirectionName(angle) {
        const directions = ['东', '东北', '北', '西北', '西', '西南', '南', '东南'];
        const angleDeg = angle * 180 / Math.PI;
        const index = Math.round(((angleDeg + 360) % 360) / 45) % 8;
        return directions[index];
    }
    
    calculateBiasDirection() {
        if (!this.playerGuess || !this.realNectarSource) return null;
        
        const dx = this.realNectarSource.x - this.playerGuess.x;
        const dy = this.realNectarSource.y - this.playerGuess.y;
        
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 1) return { direction: '完美命中', suggestion: '太棒了！继续保持！', angle: 0 };
        
        const angle = Math.atan2(dy, dx);
        const angleDeg = angle * 180 / Math.PI;
        
        let direction = '';
        let suggestion = '';
        
        if (Math.abs(angleDeg) < 22.5) {
            direction = '东方';
            suggestion = '蜜源在你标记位置的正东方，下次可以向东移动一点';
        } else if (angleDeg >= 22.5 && angleDeg < 67.5) {
            direction = '东南方';
            suggestion = '蜜源在你标记位置的东南方，下次可以向东南方向调整';
        } else if (angleDeg >= 67.5 && angleDeg < 112.5) {
            direction = '南方';
            suggestion = '蜜源在你标记位置的正南方，下次可以向南移动一点';
        } else if (angleDeg >= 112.5 && angleDeg < 157.5) {
            direction = '西南方';
            suggestion = '蜜源在你标记位置的西南方，下次可以向西南方向调整';
        } else if (Math.abs(angleDeg) >= 157.5) {
            direction = '西方';
            suggestion = '蜜源在你标记位置的正西方，下次可以向西移动一点';
        } else if (angleDeg <= -22.5 && angleDeg > -67.5) {
            direction = '东北方';
            suggestion = '蜜源在你标记位置的东北方，下次可以向东北方向调整';
        } else if (angleDeg <= -67.5 && angleDeg > -112.5) {
            direction = '北方';
            suggestion = '蜜源在你标记位置的正北方，下次可以向北移动一点';
        } else if (angleDeg <= -112.5 && angleDeg > -157.5) {
            direction = '西北方';
            suggestion = '蜜源在你标记位置的西北方，下次可以向西北方向调整';
        }
        
        return { direction, suggestion, angle, distance };
    }
    
    showResult(message, roundScore, distance, deviation) {
        const modal = document.getElementById('resultModal');
        const biasInfo = this.calculateBiasDirection();
        
        const species = this.danceModule.getCurrentSpecies();
        let deviationDetails = '';
        
        if (deviation) {
            deviationDetails = `<div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px; border-radius: 10px; margin-top: 15px;">
                <h4 style="margin: 0 0 10px 0;">📊 偏差详细分析</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 14px;">
                    <div>水平偏差: <strong>${deviation.dx.toFixed(1)}px</strong></div>
                    <div>垂直偏差: <strong>${deviation.dy.toFixed(1)}px</strong></div>
                    <div>距离误差: <strong>${deviation.distance.toFixed(1)}米</strong></div>
                    <div>偏差方向: <strong>${deviation.direction}</strong></div>
                    <div style="grid-column: 1 / -1;">方向角度: <strong>${deviation.angleDegrees.toFixed(1)}°</strong></div>
                </div>
            </div>`;
        }
        
        let biasHtml = `<p style="color: #667eea; margin-top: 10px;">
            🐝 当前蜂种: <strong>${species.name}</strong><br>
            舞蹈类型: <strong>${this.currentDanceParams.typeName}</strong><br>
            解码置信度: <strong>${(this.currentDanceParams.waggle.speed * 100).toFixed(1)}%</strong></p>`;
            
        if (biasInfo && biasInfo.direction !== '完美命中') {
            biasHtml += `<p style="color: #3498db; margin-top: 10px;">
                🧭 偏差方向：蜜源在你标记位置的<strong>${biasInfo.direction}</strong><br>
                💡 改进建议：${biasInfo.suggestion}</p>`;
        }
        
        document.getElementById('resultTitle').textContent = `第 ${this.round} 回合结果`;
        document.getElementById('resultMessage').innerHTML = message + biasHtml + deviationDetails;
        document.getElementById('resultScore').textContent = 
            `本回合得分: ${roundScore} | 误差距离: ${Math.round(distance)} 米 | 总分: ${this.score}`;
        modal.classList.add('show');
        
        document.getElementById('confirmBtn').disabled = true;
        document.getElementById('nextBtn').disabled = false;
    }
    
    closeModal() {
        document.getElementById('resultModal').classList.remove('show');
    }
    
    nextRound() {
        this.round++;
        this.playerGuess = null;
        this.gamePhase = 'dancing';
        this.closeModal();
        
        document.getElementById('confirmBtn').disabled = false;
        document.getElementById('nextBtn').disabled = true;
        
        this.generateNectarSource();
        this.startDance();
        this.updateUI();
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('round').textContent = this.round;
    }
    
    gameLoop() {
        this.renderHiveScene();
        this.renderMapScene();
        requestAnimationFrame(() => this.gameLoop());
    }
    
    renderHiveScene() {
        const ctx = this.hiveCtx;
        const canvas = this.hiveCanvas;
        
        ctx.fillStyle = '#f5e6c8';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        this.drawHive(ctx);
        this.drawFlowers(ctx);
        this.drawSunIndicator(ctx);
        
        if (this.isDancing && this.danceSequence) {
            this.updateBeeDance();
        }
        
        this.drawBee(ctx);
    }
    
    drawHive(ctx) {
        const { x, y, radius } = this.hive;
        
        ctx.fillStyle = '#d4a574';
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#8b6914';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
            ctx.stroke();
        }
        
        for (let ring = 1; ring <= 3; ring++) {
            ctx.beginPath();
            ctx.arc(x, y, radius * ring / 4, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        ctx.fillStyle = '#3d2914';
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawFlowers(ctx) {
        const flowers = [
            { x: 50, y: 50, color: '#ff6b6b' },
            { x: 450, y: 60, color: '#4ecdc4' },
            { x: 80, y: 350, color: '#ffe66d' },
            { x: 420, y: 340, color: '#95e1d3' },
            { x: 60, y: 200, color: '#f38181' },
            { x: 440, y: 220, color: '#aa96da' }
        ];
        
        flowers.forEach(flower => {
            for (let i = 0; i < 5; i++) {
                const angle = (i / 5) * Math.PI * 2;
                ctx.fillStyle = flower.color;
                ctx.beginPath();
                ctx.ellipse(
                    flower.x + Math.cos(angle) * 8,
                    flower.y + Math.sin(angle) * 8,
                    6, 10, angle, 0, Math.PI * 2
                );
                ctx.fill();
            }
            
            ctx.fillStyle = '#ffd93d';
            ctx.beginPath();
            ctx.arc(flower.x, flower.y, 5, 0, Math.PI * 2);
            ctx.fill();
        });
    }
    
    drawSunIndicator(ctx) {
        const sunVisualAngle = this.sunAngle;
        const sunX = this.hive.x + Math.sin(sunVisualAngle) * 60;
        const sunY = this.hive.y - Math.cos(sunVisualAngle) * 60;
        
        ctx.strokeStyle = 'rgba(255, 200, 0, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(this.hive.x, this.hive.y);
        ctx.lineTo(sunX, sunY);
        ctx.stroke();
        ctx.setLineDash([]);
        
        ctx.fillStyle = '#ffc107';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 12, 0, Math.PI * 2);
        ctx.fill();
        
        const timeText = Math.floor(this.currentTime) + ':' + String(Math.floor((this.currentTime % 1) * 60)).padStart(2, '0');
        ctx.fillStyle = '#333';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`时间: ${timeText}`, this.hive.x, this.hive.y - 110);
        
        const species = this.danceModule.getCurrentSpecies();
        ctx.fillStyle = '#667eea';
        ctx.font = 'bold 10px Arial';
        ctx.fillText(`蜂种: ${species.key}`, this.hive.x, this.hive.y + 100);
    }
    
    updateBeeDance() {
        if (!this.currentDanceParams || !this.danceSequence) return;
        
        this.bee.progress += 0.02 * this.currentDanceParams.waggle.speed;
        
        if (this.currentDanceParams.type === 'round') {
            this.bee.angle = this.bee.progress * 3;
            const radius = 25;
            this.bee.x = this.hive.x + Math.cos(this.bee.progress * 2) * radius;
            this.bee.y = this.hive.y + Math.sin(this.bee.progress * 2) * radius * 0.8;
        } else {
            const waggleAngle = this.currentDanceParams.waggle.angle;
            const waggleLength = 40;
            const phase = (this.bee.progress % 2);
            
            if (phase < 1) {
                const t = phase;
                this.bee.x = this.hive.x + Math.cos(waggleAngle) * waggleLength * (t - 0.5);
                this.bee.y = this.hive.y + Math.sin(waggleAngle) * waggleLength * (t - 0.5);
                this.bee.angle = waggleAngle;
            } else {
                const t = phase - 1;
                const turnAngle = waggleAngle + Math.PI + Math.sin(t * Math.PI * 2) * 0.5;
                this.bee.x = this.hive.x + Math.cos(turnAngle) * 15;
                this.bee.y = this.hive.y + Math.sin(turnAngle) * 15;
                this.bee.angle = turnAngle;
            }
        }
    }
    
    drawBee(ctx) {
        const { x, y, angle } = this.bee;
        
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        
        ctx.fillStyle = 'rgba(200, 220, 255, 0.6)';
        ctx.beginPath();
        ctx.ellipse(-5, -8, 8, 5, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-5, 8, 8, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(-8, -6, 4, 12);
        ctx.fillRect(0, -6, 4, 12);
        
        ctx.fillStyle = '#1a1a1a';
        ctx.beginPath();
        ctx.arc(10, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(12, -2, 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
    
    renderMapScene() {
        const ctx = this.mapCtx;
        const canvas = this.mapCanvas;
        
        ctx.fillStyle = '#90EE90';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        this.drawMapGrid(ctx);
        this.drawMapHive(ctx);
        this.drawMapFlowers(ctx);
        
        if (this.playerGuess) {
            this.drawPlayerGuess(ctx);
        }
        
        if (this.gamePhase === 'result') {
            this.drawRealNectar(ctx);
            this.drawDistanceLine(ctx);
            this.drawDecodedPosition(ctx);
        }
    }
    
    drawMapGrid(ctx) {
        ctx.strokeStyle = 'rgba(0, 100, 0, 0.2)';
        ctx.lineWidth = 1;
        
        for (let i = 0; i <= 10; i++) {
            ctx.beginPath();
            ctx.moveTo(i * 50, 0);
            ctx.lineTo(i * 50, 400);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(0, i * 40);
            ctx.lineTo(500, i * 40);
            ctx.stroke();
        }
    }
    
    drawMapHive(ctx) {
        const { x, y } = this.mapHive;
        
        ctx.fillStyle = '#d4a574';
        ctx.beginPath();
        ctx.arc(x, y, 25, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#8b6914';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.fillStyle = '#333';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('蜂巢', x, y + 40);
        
        const sunX = x + Math.sin(this.sunAngle) * 50;
        const sunY = y - Math.cos(this.sunAngle) * 50;
        
        ctx.strokeStyle = 'rgba(255, 200, 0, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(sunX, sunY);
        ctx.stroke();
        ctx.setLineDash([]);
        
        ctx.fillStyle = '#ffc107';
        ctx.beginPath();
        ctx.arc(sunX, sunY, 8, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawMapFlowers(ctx) {
        const flowers = [
            { x: 100, y: 80 },
            { x: 400, y: 100 },
            { x: 150, y: 320 },
            { x: 380, y: 300 },
            { x: 80, y: 200 },
            { x: 420, y: 180 }
        ];
        
        flowers.forEach(flower => {
            ctx.fillStyle = '#ff6b9d';
            for (let i = 0; i < 5; i++) {
                const angle = (i / 5) * Math.PI * 2;
                ctx.beginPath();
                ctx.arc(
                    flower.x + Math.cos(angle) * 5,
                    flower.y + Math.sin(angle) * 5,
                    3, 0, Math.PI * 2
                );
                ctx.fill();
            }
            ctx.fillStyle = '#ffd93d';
            ctx.beginPath();
            ctx.arc(flower.x, flower.y, 3, 0, Math.PI * 2);
            ctx.fill();
        });
    }
    
    drawPlayerGuess(ctx) {
        const { x, y } = this.playerGuess;
        
        ctx.strokeStyle = '#e74c3c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(x - 20, y);
        ctx.lineTo(x + 20, y);
        ctx.moveTo(x, y - 20);
        ctx.lineTo(x, y + 20);
        ctx.stroke();
        
        ctx.fillStyle = '#e74c3c';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('你的猜测', x, y - 25);
    }
    
    drawRealNectar(ctx) {
        const { x, y } = this.realNectarSource;
        
        ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
        ctx.beginPath();
        ctx.arc(x, y, 30, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#ff8c00';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(x + Math.cos(angle) * 15, y + Math.sin(angle) * 15);
            ctx.lineTo(x + Math.cos(angle) * 25, y + Math.sin(angle) * 25);
            ctx.stroke();
        }
        
        ctx.fillStyle = '#ff8c00';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('真实蜜源', x, y + 40);
    }
    
    drawDecodedPosition(ctx) {
        const decoded = this.danceModule.decodeDance(this.currentDanceParams, this.sunAngle);
        const x = this.mapHive.x + decoded.cartesian.x;
        const y = this.mapHive.y + decoded.cartesian.y;
        
        ctx.strokeStyle = '#9b59b6';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.arc(x, y, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        
        ctx.fillStyle = '#9b59b6';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('解码位置', x, y + 35);
        ctx.fillText(`置信度: ${(decoded.confidence * 100).toFixed(0)}%`, x, y + 48);
    }
    
    drawDistanceLine(ctx) {
        const { x: guessX, y: guessY } = this.playerGuess;
        const { x: realX, y: realY } = this.realNectarSource;
        
        const dx = realX - guessX;
        const dy = realY - guessY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        const midX = (guessX + realX) / 2;
        const midY = (guessY + realY) / 2;
        
        const gradient = ctx.createLinearGradient(guessX, guessY, realX, realY);
        gradient.addColorStop(0, 'rgba(231, 76, 60, 0.8)');
        gradient.addColorStop(0.5, 'rgba(155, 89, 182, 0.6)');
        gradient.addColorStop(1, 'rgba(46, 204, 113, 0.8)');
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.moveTo(guessX, guessY);
        ctx.lineTo(realX, realY);
        ctx.stroke();
        ctx.setLineDash([]);
        
        this.drawBiasArrow(ctx, guessX, guessY, realX, realY, distance, angle);
        this.drawDeviationInfo(ctx, midX, midY, distance, angle);
    }
    
    drawBiasArrow(ctx, fromX, fromY, toX, toY, distance, angle) {
        if (distance < 5) return;
        
        const midX = (fromX + toX) / 2;
        const midY = (fromY + toY) / 2;
        
        const arrowSize = Math.min(20, Math.max(10, distance / 10));
        const arrowX = midX;
        const arrowY = midY;
        
        ctx.save();
        ctx.translate(arrowX, arrowY);
        ctx.rotate(angle);
        
        const gradient = ctx.createLinearGradient(-arrowSize, 0, arrowSize, 0);
        gradient.addColorStop(0, '#f39c12');
        gradient.addColorStop(1, '#e74c3c');
        
        ctx.fillStyle = gradient;
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(arrowSize, 0);
        ctx.lineTo(-arrowSize, -arrowSize * 0.6);
        ctx.lineTo(-arrowSize * 0.5, 0);
        ctx.lineTo(-arrowSize, arrowSize * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(-arrowSize * 0.5, 0);
        ctx.lineTo(-distance / 2, 0);
        ctx.stroke();
        
        ctx.restore();
        
        this.drawDirectionIndicator(ctx, fromX, fromY, angle, distance);
    }
    
    drawDirectionIndicator(ctx, fromX, fromY, angle, distance) {
        const indicatorRadius = 30;
        const indicatorX = fromX + Math.cos(angle) * indicatorRadius;
        const indicatorY = fromY + Math.sin(angle) * indicatorRadius;
        
        const directions = ['东', '东北', '北', '西北', '西', '西南', '南', '东南'];
        const angleDeg = angle * 180 / Math.PI;
        const index = Math.round(((angleDeg + 360) % 360) / 45) % 8;
        const directionName = directions[index];
        
        ctx.save();
        ctx.translate(indicatorX, indicatorY);
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.strokeStyle = '#3498db';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-35, -15, 70, 30, 8);
        ctx.fill();
        ctx.stroke();
        
        ctx.fillStyle = '#2c3e50';
        ctx.font = 'bold 11px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`→ ${directionName}`, 0, 0);
        
        ctx.restore();
    }
    
    drawDeviationInfo(ctx, midX, midY, distance, angle) {
        const accuracy = Math.max(0, 100 - distance / 2);
        const angleDeg = angle * 180 / Math.PI;
        
        const directions = ['东', '东北', '北', '西北', '西', '西南', '南', '东南'];
        const index = Math.round(((angleDeg + 360) % 360) / 45) % 8;
        const directionName = directions[index];
        
        const infoX = midX;
        const infoY = midY + 50;
        
        ctx.save();
        
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.strokeStyle = this.getScoreColor(accuracy);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(infoX - 70, infoY - 30, 140, 60, 10);
        ctx.fill();
        ctx.stroke();
        
        ctx.fillStyle = '#2c3e50';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        
        ctx.fillText(`偏差: ${Math.round(distance)}米`, infoX, infoY - 20);
        ctx.fillText(`方向: ${directionName} (${angleDeg.toFixed(1)}°)`, infoX, infoY - 5);
        
        ctx.fillStyle = this.getScoreColor(accuracy);
        ctx.font = 'bold 13px Arial';
        ctx.fillText(`准确度: ${accuracy.toFixed(0)}%`, infoX, infoY + 12);
        
        ctx.restore();
    }
    
    getScoreColor(score) {
        if (score >= 80) return '#27ae60';
        if (score >= 50) return '#f39c12';
        return '#e74c3c';
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new BeeDanceGame();
});
