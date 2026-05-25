
'use strict';

(function(root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.BeeDance = factory();
    }
}(typeof self !== 'undefined' ? self : this, function() {

    const BEE_SPECIES = {
        WESTERN: {
            name: '西方蜜蜂 (Apis mellifera)',
            waggleDurationPer100m: 1.0,
            roundDanceThreshold: 50,
            transitionDanceThreshold: 100,
            angleAccuracy: 1.0,
            distanceAccuracy: 0.95
        },
        ASIATIC: {
            name: '东方蜜蜂 (Apis cerana)',
            waggleDurationPer100m: 0.85,
            roundDanceThreshold: 40,
            transitionDanceThreshold: 80,
            angleAccuracy: 0.92,
            distanceAccuracy: 0.90
        },
        GIANT: {
            name: '大蜜蜂 (Apis dorsata)',
            waggleDurationPer100m: 1.2,
            roundDanceThreshold: 60,
            transitionDanceThreshold: 120,
            angleAccuracy: 0.98,
            distanceAccuracy: 0.97
        },
        DWARF: {
            name: '小蜜蜂 (Apis florea)',
            waggleDurationPer100m: 0.75,
            roundDanceThreshold: 30,
            transitionDanceThreshold: 70,
            angleAccuracy: 0.88,
            distanceAccuracy: 0.85
        }
    };

    const DANCE_TYPES = {
        ROUND: 'round',
        TRANSITION: 'transition',
        WAGGLE: 'waggle'
    };

    class BeeDanceModule {
        constructor(species = 'WESTERN') {
            this.setSpecies(species);
        }

        setSpecies(speciesKey) {
            if (!BEE_SPECIES[speciesKey]) {
                throw new Error(`未知蜂种: ${speciesKey}`);
            }
            this.species = BEE_SPECIES[speciesKey];
            this.speciesKey = speciesKey;
        }

        getAvailableSpecies() {
            return Object.keys(BEE_SPECIES).map(key => ({
                key: key,
                name: BEE_SPECIES[key].name
            }));
        }

        getCurrentSpecies() {
            return {
                key: this.speciesKey,
                ...this.species
            };
        }

        polarToCartesian(distance, angleRadians) {
            return {
                x: distance * Math.cos(angleRadians),
                y: distance * Math.sin(angleRadians)
            };
        }

        cartesianToPolar(x, y) {
            return {
                distance: Math.sqrt(x * x + y * y),
                angle: Math.atan2(y, x)
            };
        }

        encodeDance(distance, angleRadians, sunAngle = 0, timeOfDay = 12) {
            if (distance < 0) {
                throw new Error('距离不能为负数');
            }

            const danceType = this._determineDanceType(distance);
            const waggleParams = this._calculateWaggleParameters(distance, angleRadians, sunAngle, timeOfDay);

            return {
                type: danceType,
                typeName: this._getDanceTypeName(danceType),
                distance: distance,
                sourceAngle: angleRadians,
                sunAngle: sunAngle,
                timeOfDay: timeOfDay,
                waggle: waggleParams,
                species: this.speciesKey,
                encodingTimestamp: Date.now()
            };
        }

        _determineDanceType(distance) {
            if (distance < this.species.roundDanceThreshold) {
                return DANCE_TYPES.ROUND;
            } else if (distance < this.species.transitionDanceThreshold) {
                return DANCE_TYPES.TRANSITION;
            } else {
                return DANCE_TYPES.WAGGLE;
            }
        }

        _getDanceTypeName(type) {
            const names = {
                [DANCE_TYPES.ROUND]: '圆舞',
                [DANCE_TYPES.TRANSITION]: '镰刀舞',
                [DANCE_TYPES.WAGGLE]: '八字舞'
            };
            return names[type] || '未知';
        }

        _calculateWaggleParameters(distance, angleRadians, sunAngle, timeOfDay) {
            const waggleAngle = this._calculateWaggleAngle(angleRadians, sunAngle, timeOfDay);
            const waggleDuration = this._calculateWaggleDuration(distance);
            const waggleFrequency = this._calculateWaggleFrequency(distance);
            const loopCount = this._calculateLoopCount(distance);

            return {
                angle: waggleAngle,
                angleDegrees: waggleAngle * 180 / Math.PI,
                duration: waggleDuration,
                frequency: waggleFrequency,
                loopCount: loopCount,
                speed: this.species.waggleDurationPer100m / (waggleDuration / 100),
                actualDistance: distance
            };
        }

        _calculateWaggleAngle(sourceAngle, sunAngle, timeOfDay) {
            let danceAngle = sourceAngle - sunAngle;

            const normalizedTime = (timeOfDay - 6) / 12;
            const sunHeight = Math.sin(normalizedTime * Math.PI);
            
            if (sunHeight > 0.7) {
                const timeDeviation = Math.abs(normalizedTime - 0.5) * 2;
                const compensationStrength = (1 - timeDeviation) * sunHeight;
                
                const eastWestComponent = Math.cos(sourceAngle);
                const compensation = compensationStrength * 0.2 * eastWestComponent;
                danceAngle += compensation;
            }

            while (danceAngle > Math.PI) danceAngle -= 2 * Math.PI;
            while (danceAngle < -Math.PI) danceAngle += 2 * Math.PI;

            return danceAngle;
        }

        _calculateWaggleDuration(distance) {
            return distance * this.species.waggleDurationPer100m / 100;
        }

        _calculateWaggleFrequency(distance) {
            const baseFrequency = 15;
            const distanceFactor = Math.min(1, distance / 200);
            return baseFrequency * (1 + distanceFactor * 0.5);
        }

        _calculateLoopCount(distance) {
            const baseLoops = 5;
            const distanceFactor = Math.min(1, distance / 500);
            return Math.round(baseLoops + distanceFactor * 10);
        }

        decodeDance(danceParams, sunAngle = 0) {
            if (!danceParams || !danceParams.waggle) {
                throw new Error('无效的舞蹈参数');
            }

            const { type, waggle, timeOfDay } = danceParams;

            const estimatedDistance = this._decodeDistance(waggle, type);
            const estimatedAngle = this._decodeAngle(waggle.angle, sunAngle, timeOfDay || 12);

            return {
                estimatedDistance: estimatedDistance,
                estimatedAngle: estimatedAngle,
                estimatedAngleDegrees: estimatedAngle * 180 / Math.PI,
                confidence: this._calculateConfidence(type, waggle),
                decodedFrom: type,
                cartesian: this.polarToCartesian(estimatedDistance, estimatedAngle)
            };
        }

        _decodeDistance(waggle, danceType) {
            if (waggle.actualDistance !== undefined) {
                return waggle.actualDistance;
            }

            if (waggle.duration) {
                return waggle.duration * 100 / this.species.waggleDurationPer100m;
            }

            if (waggle.speed) {
                return (this.species.waggleDurationPer100m / waggle.speed) * 100;
            }

            return null;
        }

        _decodeAngle(waggleAngle, sunAngle, timeOfDay = 12) {
            let sourceAngle = waggleAngle + sunAngle;

            const normalizedTime = (timeOfDay - 6) / 12;
            const sunHeight = Math.sin(normalizedTime * Math.PI);
            if (sunHeight > 0.7) {
                const timeDeviation = Math.abs(normalizedTime - 0.5) * 2;
                const compensationStrength = (1 - timeDeviation) * sunHeight;
                
                const eastWestComponent = Math.cos(sourceAngle);
                const compensation = compensationStrength * 0.2 * eastWestComponent;
                sourceAngle -= compensation;
            }

            while (sourceAngle > Math.PI) sourceAngle -= 2 * Math.PI;
            while (sourceAngle < -Math.PI) sourceAngle += 2 * Math.PI;

            return sourceAngle;
        }

        _calculateConfidence(danceType, waggle) {
            let confidence = this.species.angleAccuracy * this.species.distanceAccuracy;

            if (danceType === DANCE_TYPES.ROUND) {
                confidence *= 0.7;
            } else if (danceType === DANCE_TYPES.TRANSITION) {
                confidence *= 0.85;
            }

            if (waggle.loopCount > 10) {
                confidence *= 1.05;
            }

            return Math.min(1, confidence);
        }

        encodeDanceFromCartesian(x, y, hiveX = 0, hiveY = 0, sunAngle = 0, timeOfDay = 12) {
            const relativeX = x - hiveX;
            const relativeY = y - hiveY;
            const polar = this.cartesianToPolar(relativeX, relativeY);

            return this.encodeDance(polar.distance, polar.angle, sunAngle, timeOfDay);
        }

        decodeDanceToCartesian(danceParams, sunAngle = 0, hiveX = 0, hiveY = 0) {
            const decoded = this.decodeDance(danceParams, sunAngle);
            return {
                x: hiveX + decoded.cartesian.x,
                y: hiveY + decoded.cartesian.y,
                ...decoded
            };
        }

        calculateDeviation(realSource, decodedSource) {
            const distanceError = Math.abs(realSource.distance - decodedSource.estimatedDistance);
            const angleError = Math.abs(realSource.angle - decodedSource.estimatedAngle);

            let normalizedAngleError = angleError;
            while (normalizedAngleError > Math.PI) {
                normalizedAngleError = 2 * Math.PI - normalizedAngleError;
            }

            const realCartesian = this.polarToCartesian(realSource.distance, realSource.angle);
            const decodedCartesian = decodedSource.cartesian;
            const euclideanDistance = Math.sqrt(
                Math.pow(realCartesian.x - decodedCartesian.x, 2) +
                Math.pow(realCartesian.y - decodedCartesian.y, 2)
            );

            return {
                distanceError: distanceError,
                angleError: normalizedAngleError,
                angleErrorDegrees: normalizedAngleError * 180 / Math.PI,
                euclideanDistance: euclideanDistance,
                accuracy: Math.max(0, 1 - euclideanDistance / realSource.distance)
            };
        }

        generateDanceSequence(danceParams) {
            const sequence = [];
            const { type, waggle } = danceParams;

            if (type === DANCE_TYPES.ROUND) {
                for (let i = 0; i < waggle.loopCount; i++) {
                    sequence.push({
                        phase: 'circle',
                        direction: i % 2 === 0 ? 'clockwise' : 'counterclockwise',
                        duration: waggle.duration / waggle.loopCount
                    });
                }
            } else {
                for (let i = 0; i < waggle.loopCount; i++) {
                    sequence.push({
                        phase: 'waggle',
                        angle: waggle.angle,
                        duration: waggle.duration / waggle.loopCount
                    });
                    sequence.push({
                        phase: 'turn',
                        direction: i % 2 === 0 ? 'left' : 'right',
                        angle: Math.PI
                    });
                }
            }

            return sequence;
        }

        compareSpeciesDance(distance, angleRadians, sunAngle = 0, timeOfDay = 12) {
            const results = {};
            const originalSpecies = this.speciesKey;

            Object.keys(BEE_SPECIES).forEach(speciesKey => {
                this.setSpecies(speciesKey);
                results[speciesKey] = {
                    name: this.species.name,
                    dance: this.encodeDance(distance, angleRadians, sunAngle, timeOfDay)
                };
            });

            this.setSpecies(originalSpecies);
            return results;
        }
    }

    BeeDanceModule.SPECIES = BEE_SPECIES;
    BeeDanceModule.DANCE_TYPES = DANCE_TYPES;

    return BeeDanceModule;
}));
