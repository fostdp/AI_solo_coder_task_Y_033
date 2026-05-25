
# 🐝 蜜蜂舞蹈模拟游戏 - 工程化落地说明

## 📋 概述

本项目是基于初始版本的工程化升级，主要改进了后端幂等性校验和前端偏差矢量显示功能。

## ✨ 新增功能

### 1. 后端API幂等性校验

#### 🔧 功能说明
- **防止重复提交**: 确保同一请求多次提交不会产生重复记录
- **支持两种幂等方式**:
  - `X-Idempotency-Key` 请求头方式: 客户端自定义唯一标识
  - 自动请求哈希方式: 基于请求内容和时间自动生成

#### 📊 实现细节
```javascript
// 方式1: 使用自定义幂等Key
const response = await fetch('/api/record', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'X-Idempotency-Key': 'your-unique-key-here'
    },
    body: JSON.stringify(data)
});

// 方式2: 自动请求哈希 (5秒内相同请求自动去重)
const response = await fetch('/api/record', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
});
```

#### 🧪 测试方法
```bash
npm install
npm start
# 新开终端运行
npm test
```

### 2. 前端偏差矢量箭头显示

#### 🎯 视觉增强功能
- **渐变色连接线**: 从猜测位置到真实位置使用彩色渐变线
- **动态方向箭头**: 根据偏差距离自动调整大小的箭头指示器
- **方向标签**: 实时显示偏差的具体方向（东/南/西/北/东北等）
- **详细信息面板**: 包含距离、角度、准确度等量化指标

#### 🔍 显示内容
| 项目 | 说明 |
|-----|------|
| 偏差距离 | 欧几里得距离计算 (米) |
| 偏差方向 | 8个方向的方位描述 |
| 方向角度 | 精确到小数点后1位的角度值 |
| 水平/垂直偏差 | X轴和Y轴的坐标差 |
| 准确度 | 基于距离的评分 (0-100%) |

#### 🎨 视觉效果
```
🌈 渐变色连接: 红 → 紫 → 绿
🔺 方向箭头:  自适应大小 (10-20px)
📊 信息面板:  圆角白框 + 彩色边框
📍 方向标签:  悬浮式方向指示
```

### 3. 数据验证中间件

#### ✅ 验证规则
- `round`: 必须是正整数
- `playerGuess`: 必须包含 x, y 数值坐标
- `realNectar`: 必须包含 x, y 数值坐标
- 其他字段: 自动校验和范围限制

#### 🚫 错误响应
```json
{
    "success": false,
    "error": "INVALID_ROUND",
    "message": "回合号必须是正整数"
}
```

## 🏗️ 架构设计

### 后端架构
```
server.js
├── 📦 依赖模块 (express, cors, crypto)
├── 🗄️  数据存储
│   ├── gameRecords[]       - 玩家记录
│   ├── nectarSources[]     - 蜜源数据
│   └── idempotencyCache    - 幂等缓存 (Map)
├── 🛡️  中间件层
│   ├── idempotencyMiddleware - 幂等性校验
│   └── validateRecordData     - 数据验证
├── 🔌 API端点
│   ├── POST /api/nectar    - 蜜源提交
│   ├── POST /api/record    - 记录提交
│   ├── GET  /api/records   - 查询记录
│   ├── GET  /api/stats     - 统计数据
│   └── DELETE /api/records - 清除数据
└── 🧮 工具函数
    ├── getDirectionName     - 方向名称映射
    ├── calculateDeviation   - 偏差计算
    └── (定时缓存清理)
```

### 前端架构
```
game.js
├── 🐝 BeeDanceGame 类
│   ├── 🎨 渲染模块
│   │   ├── drawDistanceLine       - 偏差连接线
│   │   ├── drawBiasArrow          - 方向箭头
│   │   ├── drawDirectionIndicator - 方向标签
│   │   └── drawDeviationInfo      - 信息面板
│   ├── 🔌 API模块
│   │   ├── generateIdempotencyKey - 幂等键生成
│   │   └── confirmGuess           - 提交猜测
│   └── 📊 计算模块
│       ├── getDirectionName       - 方向计算
│       └── calculateBiasDirection - 偏差分析
└── 🎯 蜜蜂舞蹈模块 (beeDance.js)
    ├── encodeDance                - 编码舞蹈参数
    ├── decodeDance                - 解码位置信息
    └── 多种蜂种支持
```

## 🧪 测试覆盖

### 自动化测试
```bash
# 完整测试套件
npm run test:all

# 仅测试舞蹈编解码
npm run test:dance

# 仅测试工程化功能
npm test
```

### 测试用例清单
| 测试项 | 说明 | 状态 |
|-------|------|------|
| 幂等性校验 (无Key) | 基于round去重 | ✅ |
| 幂等性校验 (有Key) | 基于X-Idempotency-Key | ✅ |
| 数据验证 - 缺少round | 400错误 | ✅ |
| 数据验证 - 格式错误 | 400错误 | ✅ |
| 数据验证 - 有效数据 | 200成功 | ✅ |
| 偏差计算准确性 | 距离/方向/坐标 | ✅ |
| 蜜源API幂等性 | 重复提交 | ✅ |
| 查询记录 | 列表返回 | ✅ |
| 统计数据 | 汇总计算 | ✅ |

## 📈 性能优化

### 幂等缓存管理
- **TTL机制**: 24小时自动过期
- **定时清理**: 每小时扫描并清理过期缓存
- **内存优化**: 使用哈希映射存储，O(1)查找

### 前端渲染优化
- **离屏计算**: 所有数学计算在绘制前完成
- **条件渲染**: 只在结果阶段绘制偏差元素
- **渐变绘制**: 使用Canvas原生渐变，性能优异

## 🚀 快速开始

### 安装依赖
```bash
npm install
```

### 启动服务
```bash
npm start
# 访问 http://localhost:3000
```

### 运行测试
```bash
# 确保服务已启动后执行
npm test
```

## 📚 API文档

### POST /api/record
提交玩家猜测记录

**Headers**:
- `Content-Type: application/json`
- `X-Idempotency-Key: <可选，唯一标识>`

**Request Body**:
```json
{
    "round": 1,
    "score": 85,
    "distance": 30,
    "playerGuess": { "x": 150, "y": 200 },
    "realNectar": { "x": 140, "y": 210 },
    "danceType": "waggle",
    "species": "WESTERN"
}
```

**Response**:
```json
{
    "success": true,
    "data": {
        "id": 1234567890,
        "round": 1,
        "score": 85,
        "distance": 14.14,
        "deviation": {
            "dx": -10,
            "dy": 10,
            "direction": "东南",
            "angleDegrees": 135.0
        },
        "timestamp": "2024-01-01T12:00:00.000Z"
    },
    "fromCache": true,
    "message": "幂等性校验通过"
}
```

## 🔒 安全特性

### 幂等性保护
- 防止网络重试导致的重复数据
- 防止用户误操作多次点击
- 支持客户端自定义幂等键

### 数据验证
- 输入参数类型校验
- 必填字段存在性检查
- 数值范围边界检查

## 🎯 适用场景

1. **在线教育平台**: 稳定的学习数据记录
2. **科学研究实验**: 可重复的实验数据采集
3. **高并发游戏**: 防止网络波动导致的数据异常
4. **移动端应用**: 弱网环境下的可靠提交

## 📝 更新日志

### v2.0.0 (工程化版本)
- ✨ 新增后端API幂等性校验
- ✨ 增强前端偏差矢量箭头显示
- ✨ 添加详细偏差分析面板
- ✨ 实现数据验证中间件
- ✨ 完善自动化测试套件
- 📝 更新工程化文档
- 🐛 修复已知问题

### v1.0.0 (初始版本)
- 基础蜜蜂舞蹈模拟功能
- 蜂种选择支持
- 基本得分系统

## 🤝 贡献指南

1. Fork本项目
2. 创建特性分支
3. 提交更改
4. 发起Pull Request

## 📄 许可证

MIT License
