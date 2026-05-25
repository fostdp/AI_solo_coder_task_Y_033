const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

let gameRecords = [];
let nectarSources = [];
let idempotencyCache = new Map();

const IDEMPOTENCY_TTL = 24 * 60 * 60 * 1000;

function generateRequestHash(req) {
    const { body, originalUrl, method } = req;
    const hash = crypto.createHash('sha256');
    hash.update(JSON.stringify({ method, url: originalUrl, body }));
    return hash.digest('hex');
}

function idempotencyMiddleware(req, res, next) {
    const idempotencyKey = req.headers['x-idempotency-key'];
    
    if (idempotencyKey) {
        const cached = idempotencyCache.get(idempotencyKey);
        if (cached) {
            const now = Date.now();
            if (now - cached.timestamp < IDEMPOTENCY_TTL) {
                return res.json({
                    success: true,
                    data: cached.data,
                    message: '幂等性校验通过（通过X-Idempotency-Key）',
                    fromCache: true
                });
            } else {
                idempotencyCache.delete(idempotencyKey);
            }
        }
        
        res.sendIdempotentResponse = (data) => {
            idempotencyCache.set(idempotencyKey, {
                data,
                timestamp: Date.now()
            });
            res.json(data);
        };
    } else {
        const requestHash = generateRequestHash(req);
        const now = Date.now();
        const recentRequest = Array.from(idempotencyCache.entries())
            .find(([key, value]) => {
                if (key.startsWith('hash_')) {
                    const [_, hash, timestamp] = key.split('_');
                    return hash === requestHash && now - parseInt(timestamp) < 5000;
                }
                return false;
            });
        
        if (recentRequest) {
            return res.json({
                success: true,
                data: recentRequest[1].data,
                message: '幂等性校验通过（重复请求检测）',
                fromCache: true
            });
        }
        
        const hashKey = `hash_${requestHash}_${now}`;
        res.sendIdempotentResponse = (data) => {
            idempotencyCache.set(hashKey, {
                data,
                timestamp: now
            });
            res.json(data);
        };
    }
    
    next();
}

function validateRecordData(req, res, next) {
    const { round, playerGuess, realNectar } = req.body;
    
    if (round === undefined || round === null) {
        return res.status(400).json({
            success: false,
            error: 'INVALID_ROUND',
            message: '回合号(round)是必填参数'
        });
    }
    
    if (!Number.isInteger(round) || round < 1) {
        return res.status(400).json({
            success: false,
            error: 'INVALID_ROUND',
            message: '回合号必须是正整数'
        });
    }
    
    if (!playerGuess || typeof playerGuess.x !== 'number' || typeof playerGuess.y !== 'number') {
        return res.status(400).json({
            success: false,
            error: 'INVALID_GUESS',
            message: '玩家猜测位置(playerGuess)必须包含x、y坐标'
        });
    }
    
    if (!realNectar || typeof realNectar.x !== 'number' || typeof realNectar.y !== 'number') {
        return res.status(400).json({
            success: false,
            error: 'INVALID_NECTAR',
            message: '真实蜜源位置(realNectar)必须包含x、y坐标'
        });
    }
    
    next();
}

setInterval(() => {
    const now = Date.now();
    Array.from(idempotencyCache.entries()).forEach(([key, value]) => {
        if (now - value.timestamp > IDEMPOTENCY_TTL) {
            idempotencyCache.delete(key);
        }
    });
}, 60 * 60 * 1000);

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/api/nectar', idempotencyMiddleware, (req, res) => {
    const { x, y, distance, angle, round, currentTime, compensatedAngle, danceParams } = req.body;
    
    if (round === undefined || round === null) {
        return res.status(400).json({
            success: false,
            error: 'INVALID_ROUND',
            message: '回合号(round)是必填参数'
        });
    }
    
    const existingRecord = nectarSources.find(n => n.round === round);
    if (existingRecord) {
        const response = { 
            success: true, 
            data: existingRecord, 
            message: '该回合蜜源已存在，幂等性校验通过',
            fromCache: true
        };
        if (res.sendIdempotentResponse) {
            return res.sendIdempotentResponse(response);
        }
        return res.json(response);
    }
    
    const nectarSource = {
        id: Date.now(),
        x,
        y,
        distance,
        angle,
        round,
        currentTime,
        compensatedAngle,
        danceParams: danceParams ? {
            type: danceParams.type,
            typeName: danceParams.typeName,
            waggle: danceParams.waggle
        } : undefined,
        timestamp: new Date().toISOString()
    };
    nectarSources.push(nectarSource);
    
    const response = { success: true, data: nectarSource };
    if (res.sendIdempotentResponse) {
        res.sendIdempotentResponse(response);
    } else {
        res.json(response);
    }
});

app.get('/api/nectar', (req, res) => {
    res.json({ success: true, data: nectarSources });
});

app.post('/api/record', idempotencyMiddleware, validateRecordData, (req, res) => {
    const {
        round,
        score,
        distance,
        playerGuess,
        realNectar,
        danceType,
        species,
        decodedPosition,
        confidence,
        deviation
    } = req.body;
    
    const existingRecord = gameRecords.find(r => r.round === round);
    if (existingRecord) {
        const response = { 
            success: true, 
            data: existingRecord, 
            message: '该回合记录已存在，幂等性校验通过',
            fromCache: true
        };
        if (res.sendIdempotentResponse) {
            return res.sendIdempotentResponse(response);
        }
        return res.json(response);
    }
    
    const dx = realNectar.x - playerGuess.x;
    const dy = realNectar.y - playerGuess.y;
    const calculatedDistance = Math.sqrt(dx * dx + dy * dy);
    const calculatedAngle = Math.atan2(dy, dx);
    
    const record = {
        id: Date.now(),
        round,
        score: Math.max(0, Math.min(100, score)),
        distance: calculatedDistance,
        playerGuess,
        realNectar,
        danceType,
        species,
        decodedPosition,
        confidence,
        deviation: {
            dx,
            dy,
            distance: calculatedDistance,
            angle: calculatedAngle,
            angleDegrees: calculatedAngle * 180 / Math.PI,
            direction: getDirectionName(calculatedAngle),
            userProvided: deviation
        },
        timestamp: new Date().toISOString()
    };
    
    gameRecords.push(record);
    
    const response = { success: true, data: record };
    if (res.sendIdempotentResponse) {
        res.sendIdempotentResponse(response);
    } else {
        res.json(response);
    }
});

function getDirectionName(angle) {
    const directions = ['东', '东北', '北', '西北', '西', '西南', '南', '东南'];
    const index = Math.round(((angle * 180 / Math.PI) + 360) % 360 / 45) % 8;
    return directions[index];
}

app.get('/api/records', (req, res) => {
    res.json({ success: true, data: gameRecords });
});

app.get('/api/stats', (req, res) => {
    const totalRounds = gameRecords.length;
    const totalScore = gameRecords.reduce((sum, r) => sum + r.score, 0);
    const avgScore = totalRounds > 0 ? totalScore / totalRounds : 0;
    const avgDistance = totalRounds > 0 
        ? gameRecords.reduce((sum, r) => sum + r.distance, 0) / totalRounds 
        : 0;
    
    const danceTypeStats = {};
    gameRecords.forEach(r => {
        if (!danceTypeStats[r.danceType]) {
            danceTypeStats[r.danceType] = { count: 0, totalScore: 0 };
        }
        danceTypeStats[r.danceType].count++;
        danceTypeStats[r.danceType].totalScore += r.score;
    });
    
    res.json({
        success: true,
        data: {
            totalRounds,
            totalScore,
            avgScore: Math.round(avgScore * 100) / 100,
            avgDistance: Math.round(avgDistance * 100) / 100,
            danceTypeStats
        }
    });
});

app.delete('/api/records', (req, res) => {
    gameRecords = [];
    nectarSources = [];
    res.json({ success: true, message: '所有记录已清除' });
});

app.listen(PORT, () => {
    console.log(`蜜蜂舞蹈游戏服务器运行在 http://localhost:${PORT}`);
});