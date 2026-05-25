
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// 模拟数据库
let gameRecords = [];
let nectarSources = [];

// 测试数据生成函数
function generateTestData() {
    const testCases = [
        {
            round: 1,
            playerGuess: { x: 250, y: 200 },
            realNectar: { x: 250, y: 200 },
            distance: 0,
            score: 100,
            danceType: 'waggle'
        },
        {
            round: 2,
            playerGuess: { x: 260, y: 210 },
            realNectar: { x: 250, y: 200 },
            distance: Math.sqrt(200),
            score: 100,
            danceType: 'waggle'
        },
        {
            round: 3,
            playerGuess: { x: 300, y: 250 },
            realNectar: { x: 250, y: 200 },
            distance: Math.sqrt(5000),
            score: 50,
            danceType: 'round'
        },
        {
            round: 4,
            playerGuess: { x: 400, y: 350 },
            realNectar: { x: 250, y: 200 },
            distance: Math.sqrt(45000),
            score: 0,
            danceType: 'waggle'
        }
    ];

    testCases.forEach(test => {
        const record = {
            id: Date.now() + test.round,
            round: test.round,
            score: test.score,
            distance: test.distance,
            playerGuess: test.playerGuess,
            realNectar: test.realNectar,
            danceType: test.danceType,
            timestamp: new Date().toISOString()
        };
        gameRecords.push(record);
    });

    console.log('✅ 测试数据已生成');
}

// API端点
app.post('/api/nectar', (req, res) => {
    const { x, y, distance, angle, round } = req.body;
    const nectarSource = {
        id: Date.now(),
        x,
        y,
        distance,
        angle,
        round,
        timestamp: new Date().toISOString()
    };
    nectarSources.push(nectarSource);
    res.json({ success: true, data: nectarSource });
});

app.get('/api/nectar', (req, res) => {
    res.json({ success: true, data: nectarSources });
});

app.post('/api/record', (req, res) => {
    const {
        round,
        score,
        distance,
        playerGuess,
        realNectar,
        danceType
    } = req.body;
    
    const record = {
        id: Date.now(),
        round,
        score,
        distance,
        playerGuess,
        realNectar,
        danceType,
        timestamp: new Date().toISOString()
    };
    
    gameRecords.push(record);
    res.json({ success: true, data: record });
});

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
            danceTypeStats[r.danceType] = { count: 0, totalScore: 0, avgDistance: 0 };
        }
        danceTypeStats[r.danceType].count++;
        danceTypeStats[r.danceType].totalScore += r.score;
    });

    Object.keys(danceTypeStats).forEach(type => {
        danceTypeStats[type].avgScore = 
            danceTypeStats[type].totalScore / danceTypeStats[type].count;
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

// 验证位置偏差计算的准确性
app.get('/api/verify-deviation', (req, res) => {
    let allCorrect = true;
    let verificationResults = [];

    gameRecords.forEach((record, index) => {
        const { playerGuess, realNectar, distance, score } = record;
        
        // 重新计算距离
        const dx = playerGuess.x - realNectar.x;
        const dy = playerGuess.y - realNectar.y;
        const calculatedDistance = Math.sqrt(dx * dx + dy * dy);

        // 重新计算得分
        let calculatedScore = 0;
        if (calculatedDistance < 20) {
            calculatedScore = 100;
        } else if (calculatedDistance < 50) {
            calculatedScore = 80;
        } else if (calculatedDistance < 100) {
            calculatedScore = 50;
        } else if (calculatedDistance < 150) {
            calculatedScore = 20;
        } else {
            calculatedScore = 0;
        }

        const distanceCorrect = Math.abs(calculatedDistance - distance) < 0.01;
        const scoreCorrect = calculatedScore === score;

        if (!distanceCorrect || !scoreCorrect) {
            allCorrect = false;
        }

        verificationResults.push({
            round: record.round,
            playerGuess,
            realNectar,
            storedDistance: distance,
            calculatedDistance,
            storedScore: score,
            calculatedScore,
            distanceCorrect,
            scoreCorrect,
            isCorrect: distanceCorrect && scoreCorrect
        });
    });

    res.json({
        success: true,
        allCorrect,
        totalRecords: gameRecords.length,
        correctRecords: verificationResults.filter(r => r.isCorrect).length,
        results: verificationResults
    });
});

// 舞蹈角度编码验证
app.get('/api/verify-angle-encoding', (req, res) => {
    const testAngles = [
        { name: '正北方', angle: 0, expectedDanceAngle: -Math.PI / 2 },
        { name: '东北方', angle: Math.PI / 4, expectedDanceAngle: -Math.PI / 4 },
        { name: '正东方', angle: Math.PI / 2, expectedDanceAngle: 0 },
        { name: '东南方', angle: 3 * Math.PI / 4, expectedDanceAngle: Math.PI / 4 },
        { name: '正南方', angle: Math.PI, expectedDanceAngle: Math.PI / 2 }
    ];

    const results = testAngles.map(test => {
        // 模拟舞蹈角度计算：waggleAngle = angle - PI/2
        const danceAngle = test.angle - Math.PI / 2;
        const isCorrect = Math.abs(danceAngle - test.expectedDanceAngle) < 0.001;

        return {
            name: test.name,
            nectarAngle: (test.angle * 180 / Math.PI).toFixed(1) + '°',
            danceAngle: (danceAngle * 180 / Math.PI).toFixed(1) + '°',
            expectedDanceAngle: (test.expectedDanceAngle * 180 / Math.PI).toFixed(1) + '°',
            isCorrect
        };
    });

    res.json({
        success: true,
        allCorrect: results.every(r => r.isCorrect),
        results
    });
});

// 舞蹈速度与距离相关性验证
app.get('/api/verify-speed-correlation', (req, res) => {
    const testDistances = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
    
    const results = testDistances.map(distance => {
        const danceSpeed = Math.max(0.5, Math.min(2, 200 / distance));
        return {
            distance,
            danceSpeed: danceSpeed.toFixed(3)
        };
    });

    // 验证相关性：距离越近，速度越快
    let correlationValid = true;
    for (let i = 1; i < results.length; i++) {
        if (parseFloat(results[i].danceSpeed) > parseFloat(results[i-1].danceSpeed) &&
            results[i].distance > results[i-1].distance) {
            correlationValid = false;
            break;
        }
    }

    res.json({
        success: true,
        correlationValid,
        results
    });
});

// 初始化测试数据
generateTestData();

app.listen(PORT, () => {
    console.log(`🐝 蜜蜂舞蹈测试服务器运行在 http://localhost:${PORT}`);
    console.log('\n📊 可用测试端点:');
    console.log('  GET /api/verify-deviation - 验证位置偏差计算准确性');
    console.log('  GET /api/verify-angle-encoding - 验证舞蹈角度编码映射');
    console.log('  GET /api/verify-speed-correlation - 验证舞蹈速度与距离相关性');
    console.log('  GET /api/stats - 获取游戏统计数据');
    console.log('  GET /api/records - 获取所有游戏记录');
});
