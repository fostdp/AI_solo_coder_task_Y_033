
const http = require('http');

const BASE_URL = 'localhost';
const PORT = 3001;

function makeRequest(path, method = 'GET') {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: BASE_URL,
            port: PORT,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    resolve(data);
                }
            });
        });

        req.on('error', (e) => {
            reject(e);
        });

        req.end();
    });
}

async function runAllTests() {
    console.log('🐝 蜜蜂舞蹈后端API测试套件');
    console.log('='.repeat(60) + '\n');

    let totalPassed = 0;
    let totalFailed = 0;

    // 测试1：验证位置偏差计算准确性
    console.log('🧪 测试1：验证位置偏差计算准确性');
    try {
        const result = await makeRequest('/api/verify-deviation');
        console.log(`  总记录数: ${result.totalRecords}`);
        console.log(`  正确记录: ${result.correctRecords}`);
        console.log(`  全部正确: ${result.allCorrect ? '✅' : '❌'}`);
        
        result.results.forEach((r, i) => {
            console.log(`\n  回合 ${i + 1}:`);
            console.log(`    猜测位置: (${r.playerGuess.x}, ${r.playerGuess.y})`);
            console.log(`    真实位置: (${r.realNectar.x}, ${r.realNectar.y})`);
            console.log(`    存储距离: ${r.storedDistance.toFixed(2)}米, 计算距离: ${r.calculatedDistance.toFixed(2)}米`);
            console.log(`    存储得分: ${r.storedScore}, 计算得分: ${r.calculatedScore}`);
            console.log(`    距离计算正确: ${r.distanceCorrect ? '✅' : '❌'}`);
            console.log(`    得分计算正确: ${r.scoreCorrect ? '✅' : '❌'}`);
        });

        if (result.allCorrect) totalPassed++;
        else totalFailed++;
    } catch (e) {
        console.log(`  ❌ 测试失败: ${e.message}`);
        totalFailed++;
    }
    console.log('');

    // 测试2：验证舞蹈角度编码映射
    console.log('🧪 测试2：验证舞蹈角度编码映射');
    try {
        const result = await makeRequest('/api/verify-angle-encoding');
        console.log(`  全部正确: ${result.allCorrect ? '✅' : '❌'}`);
        
        result.results.forEach(r => {
            console.log(`\n  ${r.name}:`);
            console.log(`    蜜源方位角: ${r.nectarAngle}`);
            console.log(`    舞蹈角度: ${r.danceAngle}`);
            console.log(`    期望舞蹈角度: ${r.expectedDanceAngle}`);
            console.log(`    编码正确: ${r.isCorrect ? '✅' : '❌'}`);
        });

        if (result.allCorrect) totalPassed++;
        else totalFailed++;
    } catch (e) {
        console.log(`  ❌ 测试失败: ${e.message}`);
        totalFailed++;
    }
    console.log('');

    // 测试3：验证舞蹈速度与距离相关性
    console.log('🧪 测试3：验证舞蹈速度与距离相关性');
    try {
        const result = await makeRequest('/api/verify-speed-correlation');
        console.log(`  相关性有效: ${result.correlationValid ? '✅' : '❌'}`);
        console.log(`\n  距离-速度对应关系:`);
        result.results.forEach(r => {
            console.log(`    距离 ${r.distance}米 → 速度 ${r.danceSpeed}`);
        });

        if (result.correlationValid) totalPassed++;
        else totalFailed++;
    } catch (e) {
        console.log(`  ❌ 测试失败: ${e.message}`);
        totalFailed++;
    }
    console.log('');

    // 测试4：获取游戏统计数据
    console.log('🧪 测试4：获取游戏统计数据');
    try {
        const result = await makeRequest('/api/stats');
        console.log(`  总回合数: ${result.data.totalRounds}`);
        console.log(`  总得分: ${result.data.totalScore}`);
        console.log(`  平均得分: ${result.data.avgScore}`);
        console.log(`  平均误差: ${result.data.avgDistance}米`);
        console.log(`\n  舞蹈类型统计:`);
        Object.keys(result.data.danceTypeStats).forEach(type => {
            const stats = result.data.danceTypeStats[type];
            const typeName = type === 'round' ? '圆舞' : '八字舞';
            console.log(`    ${typeName}: ${stats.count}次, 平均得分 ${stats.avgScore.toFixed(1)}`);
        });
        totalPassed++;
    } catch (e) {
        console.log(`  ❌ 测试失败: ${e.message}`);
        totalFailed++;
    }
    console.log('');

    // 测试5：获取所有游戏记录
    console.log('🧪 测试5：获取所有游戏记录');
    try {
        const result = await makeRequest('/api/records');
        console.log(`  获取到 ${result.data.length} 条记录`);
        result.data.forEach((record, i) => {
            const typeName = record.danceType === 'round' ? '圆舞' : '八字舞';
            console.log(`\n  回合 ${i + 1}:`);
            console.log(`    舞蹈类型: ${typeName}`);
            console.log(`    误差距离: ${record.distance.toFixed(2)}米`);
            console.log(`    得分: ${record.score}`);
        });
        totalPassed++;
    } catch (e) {
        console.log(`  ❌ 测试失败: ${e.message}`);
        totalFailed++;
    }
    console.log('');

    // 汇总结果
    console.log('='.repeat(60));
    console.log('📊 测试结果汇总');
    console.log('='.repeat(60));
    console.log(`  通过: ${totalPassed} 项`);
    console.log(`  失败: ${totalFailed} 项`);
    console.log(`  成功率: ${(totalPassed / (totalPassed + totalFailed) * 100).toFixed(1)}%`);

    if (totalFailed === 0) {
        console.log('\n🎉 所有后端API测试通过！');
    } else {
        console.log('\n⚠️  部分测试失败，请检查后端代码逻辑');
    }

    return { totalPassed, totalFailed };
}

// 启动测试服务器并运行测试
const { spawn } = require('child_process');

console.log('🚀 启动测试服务器...\n');

const server = spawn('node', ['test-server.js'], {
    cwd: __dirname,
    stdio: 'pipe'
});

server.stdout.on('data', (data) => {
    const output = data.toString();
    console.log(output);
    
    if (output.includes('蜜蜂舞蹈测试服务器运行在')) {
        setTimeout(async () => {
            console.log('\n' + '='.repeat(60));
            await runAllTests();
            server.kill();
        }, 1000);
    }
});

server.stderr.on('data', (data) => {
    console.error(`服务器错误: ${data}`);
});
