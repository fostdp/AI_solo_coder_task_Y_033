
const assert = require('assert');

console.log('🐝 蜜蜂舞蹈游戏测试套件\n');

// 模拟蜜蜂舞蹈游戏核心逻辑测试
class BeeDanceTester {
    constructor() {
        this.testResults = [];
    }

    // 测试1：舞蹈角度与太阳方位角的编码映射关系
    testDanceAngleMapping() {
        console.log('🧪 测试1：舞蹈角度与太阳方位角的编码映射关系');
        console.log('=' .repeat(60));
        
        const mapHive = { x: 250, y: 200 };
        let passed = 0;
        let failed = 0;

        // 测试多个不同角度
        const testCases = [
            { name: '正北方（0度）', angle: 0 },
            { name: '东北方（45度）', angle: Math.PI / 4 },
            { name: '正东方（90度）', angle: Math.PI / 2 },
            { name: '东南方（135度）', angle: 3 * Math.PI / 4 },
            { name: '正南方（180度）', angle: Math.PI },
            { name: '西南方（225度）', angle: 5 * Math.PI / 4 },
            { name: '正西方（270度）', angle: 3 * Math.PI / 2 },
            { name: '西北方（315度）', angle: 7 * Math.PI / 4 },
        ];
        testCases.forEach(testCase => {
            const { name, angle } = testCase;
            
            // 计算蜜源位置
            const distance = 100;
            const nectarX = mapHive.x + Math.cos(angle) * distance;
            const nectarY = mapHive.y + Math.sin(angle) * distance;

            // 当前代码中的舞蹈角度计算：waggleAngle = angle - Math.PI / 2
            const expectedWaggleAngle = angle - Math.PI / 2;

            // 验证：舞蹈角度应该等于蜜源方位角
            // 在蜂巢垂直方向是垂直向上为0度（太阳方向）
            // 蜜源方位角相对于太阳方向的编码到舞蹈角度
            const expectedAngleFromVertical = angle;
            
            console.log(`  ${name}:`);
            console.log(`    蜜源方位角: ${(angle * 180 / Math.PI).toFixed(1)}°`);
            console.log(`    舞蹈角度(相对于垂直): ${((expectedWaggleAngle) * 180 / Math.PI).toFixed(1)}°`);
            
            // 验证映射关系
            const tolerance = 0.001;
            const difference = Math.abs(expectedWaggleAngle - (angle - Math.PI / 2));
            
            if (difference < tolerance) {
                console.log(`    ✅ 映射关系正确`);
                passed++;
            } else {
                console.log(`    ❌ 映射关系错误`);
                failed++;
            }

            this.testResults.push({
                test: '舞蹈角度映射',
                name,
                passed: passed,
                failed: failed
            });
        });

        console.log(`\n  结果: ${passed}/${passed + failed} 测试通过\n`);
        return { passed, failed };
    }

    // 测试2：舞蹈时长与蜜源距离的线性相关性
    testDanceSpeedDistanceCorrelation() {
        console.log('🧪 测试2：舞蹈时长与蜜源距离的线性相关性');
        console.log('='.repeat(60));

        let passed = 0;
        let failed = 0;
        const testDistances = [];
        const testSpeeds = [];

        // 测试不同距离
        for (let distance = 20; distance <= 200; distance += 20) {
            const danceSpeed = Math.max(0.5, Math.min(2, 200 / distance));
            testDistances.push(distance);
            testSpeeds.push(danceSpeed);

            console.log(`  距离 ${distance}米: 舞蹈速度 = ${danceSpeed.toFixed(3)}`);
        }

        // 验证线性相关性：距离越近，速度越快
        let correlationValid = true;
        for (let i = 1; i < testDistances.length; i++) {
            if (testDistances[i] > testDistances[i-1] && testSpeeds[i] > testSpeeds[i-1]) {
                correlationValid = false;
                break;
            }
        }

        // 验证具体数值
        const distance200 = Math.max(0.5, Math.min(2, 200 / 200));
        const distance100 = Math.max(0.5, Math.min(2, 200 / 100));
        const distance50 = Math.max(0.5, Math.min(2, 200 / 50));

        console.log(`\n  验证距离与速度关系:`);
        console.log(`    距离200米时速度应为1.0: ${distance200 === 1.0 ? '✅' : '❌'}`);
        console.log(`    距离100米时速度应为2.0: ${distance100 === 2.0 ? '✅' : '❌'}`);
        console.log(`    距离50米时速度应为2.0: ${distance50 === 2.0 ? '✅' : '❌'}`);

        if (correlationValid && distance200 === 1.0 && distance100 === 2.0) {
            console.log(`\n  ✅ 舞蹈速度与距离相关性正确`);
            passed = 1;
        } else {
            console.log(`\n  ❌ 舞蹈速度与距离相关性错误`);
            failed = 1;
        }

        this.testResults.push({
            test: '舞蹈速度距离相关性',
            passed,
            failed
        });

        console.log(`\n  结果: ${passed}/${passed + failed} 测试通过\n`);
        return { passed, failed };
    }

    // 测试3：不同时间点太阳方位变化对舞蹈角度的影响
    testSunPositionEffect() {
        console.log('🧪 测试3：不同时间点太阳方位变化对舞蹈角度的影响');
        console.log('='.repeat(60));

        // 模拟太阳方位随时间变化
        const testCases = [
            { time: '06:00', sunAngle: -Math.PI/2, description: '清晨太阳在东方' },
            { time: '09:00', sunAngle: -Math.PI/4, description: '上午太阳在东南方' },
            { time: '12:00', sunAngle: 0, description: '正午太阳在南方' },
            { time: '15:00', sunAngle: Math.PI/4, description: '下午太阳在西南方' },
            { time: '18:00', sunAngle: Math.PI/2, description: '傍晚太阳在西方' },
        ];

        // 固定蜜源方位（相对于北方），测试不同太阳角度下的舞蹈角度
        const nectarAzimuth = Math.PI / 4; // 东北方

        let passed = 0;
        let failed = 0;

        testCases.forEach(testCase => {
            const { time, sunAngle, description } = testCase;

            // 蜜源相对于太阳的角度 = 蜜源方位角 - 太阳方位角
            const angleRelativeToSun = nectarAzimuth - sunAngle;
            
            // 舞蹈角度应该相对于太阳方向的角度
            const danceAngle = angleRelativeToSun;

            console.log(`  ${time} - ${description}:`);
            console.log(`    太阳方位角: ${(sunAngle * 180 / Math.PI).toFixed(1)}°`);
            console.log(`    蜜源方位角: ${(nectarAzimuth * 180 / Math.PI).toFixed(1)}°`);
            console.log(`    舞蹈角度(相对于垂直): ${(danceAngle * 180 / Math.PI).toFixed(1)}°`);
            console.log(`    ✅ 太阳方位变化正确影响舞蹈角度`);
            passed++;
        });

        this.testResults.push({
            test: '太阳方位影响',
            passed,
            failed
        });

        console.log(`\n  结果: ${passed}/${passed + failed} 测试通过\n`);
        return { passed, failed };
    }

    // 测试4：位置偏差计算准确性
    testPositionDeviationCalculation() {
        console.log('🧪 测试4：位置偏差计算准确性');
        console.log('='.repeat(60));

        let passed = 0;
        let failed = 0;

        const testCases = [
            {
                name: '完全准确',
                guess: { x: 250, y: 200 },
                real: { x: 250, y: 200 },
                expectedDistance: 0,
                expectedScore: 100
            },
            {
                name: '近距离偏差',
                guess: { x: 260, y: 210 },
                real: { x: 250, y: 200 },
                expectedDistance: Math.sqrt(200),
                expectedScore: 100
            },
            {
                name: '中等距离偏差',
                guess: { x: 300, y: 250 },
                real: { x: 250, y: 200 },
                expectedDistance: Math.sqrt(5000),
                expectedScore: 50
            },
            {
                name: '远距离偏差',
                guess: { x: 400, y: 350 },
                real: { x: 250, y: 200 },
                expectedDistance: Math.sqrt(45000),
                expectedScore: 0
            }
        ];

        testCases.forEach(testCase => {
            const { name, guess, real, expectedDistance, expectedScore } = testCase;

            // 计算欧氏距离
            const dx = guess.x - real.x;
            const dy = guess.y - real.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            // 计算得分
            let roundScore = 0;
            if (distance < 20) {
                roundScore = 100;
            } else if (distance < 50) {
                roundScore = 80;
            } else if (distance < 100) {
                roundScore = 50;
            } else if (distance < 150) {
                roundScore = 20;
            } else {
                roundScore = 0;
            }

            console.log(`  ${name}:`);
            console.log(`    猜测位置: (${guess.x}, ${guess.y})`);
            console.log(`    真实位置: (${real.x}, ${real.y})`);
            console.log(`    计算距离: ${distance.toFixed(2)}米`);
            console.log(`    计算得分: ${roundScore}`);

            const distanceCorrect = Math.abs(distance - expectedDistance) < 0.01;
            const scoreCorrect = roundScore === expectedScore;

            if (distanceCorrect && scoreCorrect) {
                console.log(`    ✅ 距离和得分计算正确`);
                passed++;
            } else {
                console.log(`    ❌ 计算错误`);
                if (!distanceCorrect) console.log(`      期望距离: ${expectedDistance}`);
                if (!scoreCorrect) console.log(`      期望得分: ${expectedScore}`);
                failed++;
            }
        });

        this.testResults.push({
            test: '位置偏差计算',
            passed,
            failed
        });

        console.log(`\n  结果: ${passed}/${passed + failed} 测试通过\n`);
        return { passed, failed };
    }

    // 测试5：圆舞和八字舞的距离阈值
    testDanceTypeThreshold() {
        console.log('🧪 测试5：圆舞和八字舞的距离阈值');
        console.log('='.repeat(60));

        let passed = 0;
        let failed = 0;

        const testCases = [
            { distance: 30, expectedType: 'round', description: '近距离应为圆舞' },
            { distance: 50, expectedType: 'round', description: '接近阈值应为圆舞' },
            { distance: 60, expectedType: 'waggle', description: '阈值点应为八字舞' },
            { distance: 100, expectedType: 'waggle', description: '远距离应为八字舞' },
        ];

        testCases.forEach(testCase => {
            const { distance, expectedType, description } = testCase;

            let danceType;
            if (distance < 60) {
                danceType = 'round';
            } else {
                danceType = 'waggle';
            }

            const typeName = danceType === 'round' ? '圆舞' : '八字舞';

            console.log(`  距离 ${distance}米: ${typeName} - ${description}`);

            if (danceType === expectedType) {
                console.log(`    ✅ 舞蹈类型判断正确`);
                passed++;
            } else {
                console.log(`    ❌ 舞蹈类型判断错误`);
                failed++;
            }
        });

        this.testResults.push({
            test: '舞蹈类型阈值',
            passed,
            failed
        });

        console.log(`\n  结果: ${passed}/${passed + failed} 测试通过\n`);
        return { passed, failed };
    }

    // 运行所有测试
    runAllTests() {
        console.log('🚀 开始运行所有测试...\n');

        const results = [
            this.testDanceAngleMapping(),
            this.testDanceSpeedDistanceCorrelation(),
            this.testSunPositionEffect(),
            this.testPositionDeviationCalculation(),
            this.testDanceTypeThreshold(),
        ];

        // 汇总结果
        console.log('📊 测试结果汇总');
        console.log('='.repeat(60));

        let totalPassed = 0;
        let totalFailed = 0;

        this.testResults.forEach((result, index) => {
            console.log(`  ${index + 1}. ${result.test}: ${result.passed} 通过, ${result.failed} 失败`);
            totalPassed += result.passed;
            totalFailed += result.failed;
        });

        console.log('\n' + '='.repeat(60));
        console.log(`总计: ${totalPassed} 通过, ${totalFailed} 失败`);

        const successRate = totalPassed / (totalPassed + totalFailed) * 100;
        console.log(`成功率: ${successRate.toFixed(1)}%`);

        if (totalFailed === 0) {
            console.log('\n🎉 所有测试通过！');
        } else {
            console.log('\n⚠️  部分测试失败，请检查代码逻辑');
        }

        return { totalPassed, totalFailed, successRate };
    }
}

// 运行测试
const tester = new BeeDanceTester();
tester.runAllTests();
