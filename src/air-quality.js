export const AIR = { carbon_dioxide: { l: "CO₂", good: 800, mid: 1200 }, volatile_organic_compounds: { l: "VOC", good: 300, mid: 1000 }, volatile_organic_compounds_parts: { l: "VOC", good: 220, mid: 660 }, pm25: { l: "PM2.5", good: 12, mid: 35 }, pm10: { l: "PM10", good: 25, mid: 50 }, pm1: { l: "PM1", good: 10, mid: 25 }, aqi: { l: "AQI", good: 50, mid: 100 }, nitrogen_dioxide: { l: "NO₂", good: 40, mid: 100 }, ozone: { l: "O₃", good: 60, mid: 120 } };
export const AIR_CLASSES = Object.keys(AIR);
const HUMIDITY = { goodLow: 30, goodHigh: 60, midLow: 25, midHigh: 70 };

export const airQualityRule = deviceClass => deviceClass === "humidity" ? HUMIDITY : AIR_CLASSES.includes(deviceClass) ? AIR[deviceClass] : null;
export const airRate = (deviceClass, value) => value == null ? 0 : deviceClass === "humidity" ? (value >= HUMIDITY.goodLow && value <= HUMIDITY.goodHigh ? 0 : value >= HUMIDITY.midLow && value <= HUMIDITY.midHigh ? 1 : 2) : value <= AIR[deviceClass].good ? 0 : value <= AIR[deviceClass].mid ? 1 : 2;
