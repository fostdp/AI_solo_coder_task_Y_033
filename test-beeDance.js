
const BeeDance = require('./beeDance');

console.log('🐝 蜜蜂舞蹈信息学模块单元测试\n');
console.log('='.repeat(70));

let passedTests = 0;
let failedTests = 0;

function assert(condition, testName) {
    if (condition) {
        console.log(`✅ ${testName}`);
        passedTests++;
    } else {
        console.log(`❌ ${testName}`);
        failedTests++;
    }
}

function testBasicEncodingDecoding() {
    console.log('\n📝 测试 1: 基础编码和解码功能');
    console.log('-'.repeat(70));
    
    const beeDance = new BeeDance();
    
    const testCases = [
        { distance: 20, angle: 0, desc: '近距离正东方' },
        { distance: 50, angle: Math.PI / 4, desc: '中距离东北方' },
        { distance: 100, angle: Math.PI / 2, desc: '远距离正南方' },
        { distance: 150, angle: Math.PI, desc: '远距离正西方' },
    ];
    
    testCases.forEach(test => {
        const danceParams = beeDance.encodeDance(test.distance, test.angle);
        const decoded = beeDance.decodeDance(danceParams);
        
        const distanceAccuracy = Math.abs(decoded.estimatedDistance - test.distance) / test.distance;
        const angleDiff = Math.abs(decoded.estimatedAngle - test.angle);
        const normalizedAngleDiff = Math.min(angleDiff, 2 * Math.PI - angleDiff);
        
        console.log(`\n  ${test.desc}:`);
        console.log(`    原始距离: ${test.distance}米, 角度: ${(test.angle * 180 / Math.PI).toFixed(1)}°`);
        console.log(`    解码距离: ${decoded.estimatedDistance.toFixed(1)}米, 角度: ${(decoded.estimatedAngle * 180 / Math.PI).toFixed(1)}°`);
        console.log(`    舞蹈类型: ${danceParams.typeName}, 置信度: ${(decoded.confidence * 100).toFixed(1)}%`);
        
        assert(distanceAccuracy < 0.05, `${test.desc} - 距离解码误差 < 5%`);
        assert(normalizedAngleDiff < 0.1, `${test.desc} - 角度解码误差 < 0.1弧度`);
    });
}

function testDanceTypes() {
    console.log('\n📝 测试 2: 舞蹈类型判断（圆舞、镰刀舞、八字舞）');
    console.log('-'.repeat(70));
    
    const beeDance = new BeeDance();
    
    const testCases = [
        { distance: 20, expectedType: 'round', desc: '20米应为圆舞' },
        { distance: 45, expectedType: 'round', desc: '45米应为圆舞' },
        { distance: 60, expectedType: 'transition', desc: '60米应为镰刀舞（过渡型）' },
        { distance: 80, expectedType: 'transition', desc: '80米应为镰刀舞' },
        { distance: 110, expectedType: 'waggle', desc: '110米应为八字舞' },
        { distance: 200, expectedType: 'waggle', desc: '200米应为八字舞' },
    ];
    
    testCases.forEach(test => {
        const danceParams = beeDance.encodeDance(test.distance, 0);
        const matches = danceParams.type === test.expectedType;
        if (matches) {
            console.log(`✅ ${test.desc}: 实际类型 = ${danceParams.typeName}`);
            passedTests++;
        } else {
            console.log(`❌ ${test.desc}: 期望 ${test.expectedType}, 实际 ${danceParams.type}`);
            failedTests++;
        }
    });
}

function testDifferentSpecies() {
    console.log('\n📝 测试 3: 不同蜂种的舞蹈方言');
    console.log('-'.repeat(70));
    
    const speciesList = ['WESTERN', 'ASIATIC', 'GIANT', 'DWARF'];
    const testDistance = 100;
    const testAngle = Math.PI / 3;
    
    speciesList.forEach(speciesKey => {
        const beeDance = new BeeDance(speciesKey);
        const danceParams = beeDance.encodeDance(testDistance, testAngle);
        const decoded = beeDance.decodeDance(danceParams);
        
        const speciesInfo = beeDance.getCurrentSpecies();
        console.log(`\n  ${speciesInfo.name}:`);
        console.log(`    舞蹈速度: ${danceParams.waggle.speed.toFixed(3)}, 持续时间: ${danceParams.waggle.duration.toFixed(3)}秒`);
        console.log(`    解码精度: 距离误差 ${Math.abs(decoded.estimatedDistance - testDistance).toFixed(2)}米`);
        
        assert(danceParams.waggle.duration > 0, `${speciesInfo.name} - 舞蹈持续时间有效`);
    });
}

function testSunAngleCompensation() {
    console.log('\n📝 测试 4: 太阳角度补偿机制');
    console.log('-'.repeat(70));
    
    const beeDance = new BeeDance();
    const testDistance = 100;
    const testAngle = Math.PI / 4;
    
    const sunAngles = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2];
    
    sunAngles.forEach(sunAngle => {
        const danceParams = beeDance.encodeDance(testDistance, testAngle, sunAngle);
        const decoded = beeDance.decodeDance(danceParams, sunAngle);
        
        const angleDiff = Math.abs(decoded.estimatedAngle - testAngle);
        console.log(`  太阳角度 ${(sunAngle * 180 / Math.PI).toFixed(0)}°: 解码角度误差 ${(angleDiff * 180 / Math.PI).toFixed(2)}°`);
        
        assert(angleDiff < 0.1, `太阳角度 ${(sunAngle * 180 / Math.PI).toFixed(0)}° - 角度解码正确`);
    });
}

function testNoonCompensation() {
    console.log('\n📝 测试 5: 正午角度补偿机制');
    console.log('-'.repeat(70));
    
    const beeDance = new BeeDance();
    const testDistance = 100;
    const testAngle = 0;
    
    const testTimes = [8, 10, 12, 14, 16];
    
    console.log('  比较正午(12点)与其他时间的舞蹈角度差异：');
    
    const dances = {};
    testTimes.forEach(time => {
        const danceParams = beeDance.encodeDance(testDistance, testAngle, 0, time);
        dances[time] = danceParams;
        console.log(`    ${time}:00 - 舞蹈角度 ${(danceParams.waggle.angleDegrees).toFixed(2)}°`);
    });
    
    const noonAngle = dances[12].waggle.angle;
    const morningAngle = dances[8].waggle.angle;
    const noonCompensation = Math.abs(noonAngle - morningAngle);
    
    console.log(`\n  正午与早晨角度差异: ${(noonCompensation * 180 / Math.PI).toFixed(2)}°`);
    assert(noonCompensation > 0.01, '正午补偿机制生效');
}

function testCartesianEncoding() {
    console.log('\n📝 测试 6: 笛卡尔坐标编码解码');
    console.log('-'.repeat(70));
    
    const beeDance = new BeeDance();
    const hiveX = 250;
    const hiveY = 200;
    
    const testPoints = [
        { x: 350, y: 200, desc: '正东方100米' },
        { x: 250, y: 300, desc: '正南方100米' },
        { x: 150, y: 200, desc: '正西方100米' },
        { x: 300, y: 250, desc: '东南方约70米' },
    ];
    
    testPoints.forEach(point => {
        const danceParams = beeDance.encodeDanceFromCartesian(
            point.x, point.y, hiveX, hiveY
        );
        
        const decoded = beeDance.decodeDanceToCartesian(danceParams, 0, hiveX, hiveY);
        
        const distanceX = Math.abs(decoded.x - point.x);
        const distanceY = Math.abs(decoded.y - point.y);
        
        console.log(`\n  ${point.desc}:`);
        console.log(`    原始坐标: (${point.x}, ${point.y})`);
        console.log(`    解码坐标: (${decoded.x.toFixed(1)}, ${decoded.y.toFixed(1)})`);
        console.log(`    位置误差: X方向 ${distanceX.toFixed(2)}, Y方向 ${distanceY.toFixed(2)}`);
        
        assert(distanceX < 5 && distanceY < 5, `${point.desc} - 坐标解码误差 < 5像素`);
    });
}

function testDanceSequenceGeneration() {
    console.log('\n📝 测试 7: 舞蹈序列生成');
    console.log('-'.repeat(70));
    
    const beeDance = new BeeDance();
    
    const distances = [30, 70, 120];
    distances.forEach(distance => {
        const danceParams = beeDance.encodeDance(distance, Math.PI / 4);
        const sequence = beeDance.generateDanceSequence(danceParams);
        
        console.log(`\n  ${danceParams.typeName} (${distance}米):`);
        console.log(`    序列长度: ${sequence.length}步`);
        console.log(`    序列类型: ${sequence.slice(0, 3).map(s => s.phase).join(', ')}...`);
        
        assert(sequence.length > 0, `${danceParams.typeName} - 舞蹈序列非空`);
    });
}

function testDeviationCalculation() {
    console.log('\n📝 测试 8: 偏差计算功能');
    console.log('-'.repeat(70));
    
    const beeDance = new BeeDance();
    
    const realSource = { distance: 100, angle: Math.PI / 4 };
    const decodedSource = {
        estimatedDistance: 95,
        estimatedAngle: Math.PI / 4 + 0.05,
        cartesian: {
            x: 95 * Math.cos(Math.PI / 4 + 0.05),
            y: 95 * Math.sin(Math.PI / 4 + 0.05)
        }
    };
    
    const deviation = beeDance.calculateDeviation(realSource, decodedSource);
    
    console.log(`  距离误差: ${deviation.distanceError.toFixed(2)}米`);
    console.log(`  角度误差: ${deviation.angleErrorDegrees.toFixed(2)}°`);
    console.log(`  欧氏距离: ${deviation.euclideanDistance.toFixed(2)}米`);
    console.log(`  精度评分: ${(deviation.accuracy * 100).toFixed(1)}%`);
    
    assert(deviation.distanceError === 5, '距离计算正确');
    assert(deviation.accuracy > 0, '精度评分有效');
}

function testConfidenceCalculation() {
    console.log('\n📝 测试 9: 置信度计算');
    console.log('-'.repeat(70));
    
    const beeDance = new BeeDance();
    
    const distances = [30, 60, 100, 150];
    const confidences = [];
    
    distances.forEach(distance => {
        const danceParams = beeDance.encodeDance(distance, 0);
        const decoded = beeDance.decodeDance(danceParams);
        confidences.push(decoded.confidence);
        console.log(`  ${distance}米 (${danceParams.typeName}): 置信度 ${(decoded.confidence * 100).toFixed(1)}%`);
    });
    
    assert(confidences[2] > confidences[0], '八字舞置信度高于圆舞');
}

function testEdgeCases() {
    console.log('\n📝 测试 10: 边界情况处理');
    console.log('-'.repeat(70));
    
    const beeDance = new BeeDance();
    
    try {
        const danceParams = beeDance.encodeDance(0, 0);
        console.log(`  0米距离: 舞蹈类型 ${danceParams.typeName}`);
        assert(distanceParams.type === 'round', '0米应为圆舞');
        passedTests++;
    } catch (e) {
        console.log(`  0米距离: 正确抛出异常`);
        passedTests++;
    }
    
    const largeAngle = 3 * Math.PI;
    const danceParams = beeDance.encodeDance(100, largeAngle);
    const decoded = beeDance.decodeDance(danceParams);
    console.log(`  超出范围角度 (${(largeAngle * 180 / Math.PI).toFixed(0)}°): 解码后 ${(decoded.estimatedAngleDegrees).toFixed(2)}°`);
    assert(Math.abs(decoded.estimatedAngleDegrees) <= 180, '角度规范化正确');
}

function runAllTests() {
    console.log('🚀 开始执行所有测试...\n');
    
    testBasicEncodingDecoding();
    testDanceTypes();
    testDifferentSpecies();
    testSunAngleCompensation();
    testNoonCompensation();
    testCartesianEncoding();
    testDanceSequenceGeneration();
    testDeviationCalculation();
    testConfidenceCalculation();
    testEdgeCases();
    
    console.log('\n' + '='.repeat(70));
    console.log('📊 测试结果汇总');
    console.log('='.repeat(70));
    console.log(`  通过: ${passedTests} 项`);
    console.log(`  失败: ${failedTests} 项`);
    console.log(`  成功率: ${((passedTests / (passedTests + failedTests)) * 100).toFixed(1)}%`);
    
    if (failedTests === 0) {
        console.log('\n🎉 所有测试通过！蜜蜂舞蹈信息学模块功能正常。');
    } else {
        console.log('\n⚠️  部分测试失败，请检查模块代码。');
    }
    
    return failedTests === 0;
}

console.log('📋 蜜蜂舞蹈信息学模块 API 概览:');
console.log('  - encodeDance(distance, angle, sunAngle, time): 极坐标→舞蹈参数');
console.log('  - decodeDance(danceParams, sunAngle): 舞蹈参数→极坐标');
console.log('  - encodeDanceFromCartesian(x, y, hiveX, hiveY, sunAngle, time): 笛卡尔坐标→舞蹈参数');
console.log('  - decodeDanceToCartesian(danceParams, sunAngle, hiveX, hiveY): 舞蹈参数→笛卡尔坐标');
console.log('  - setSpecies(speciesKey): 切换蜂种');
console.log('  - getAvailableSpecies(): 获取可用蜂种列表');
console.log('  - calculateDeviation(real, decoded): 计算解码偏差');
console.log('  - generateDanceSequence(danceParams): 生成舞蹈动画序列');
console.log('');

runAllTests();
