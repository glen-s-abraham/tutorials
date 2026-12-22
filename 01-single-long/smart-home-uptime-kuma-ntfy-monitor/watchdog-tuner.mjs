import crypto from 'node:crypto';

export function generatePrivateTopic(prefix = 'home-alerts') {
  const secret = crypto.randomBytes(6).toString('hex');
  return `${prefix}-${secret}`;
}

export function evaluatePingMonitor(profile, outageWindows) {
  const alertWindowSec = profile.maxRetries * profile.retryIntervalSec;
  let falseAlarms = 0;
  let realOutagesCaught = 0;

  for (const event of outageWindows) {
    const triggersDown = event.unreachableSec >= alertWindowSec;
    if (event.kind === 'wifi-sleep-blip' && triggersDown) {
      falseAlarms += 1;
    }
    if (event.kind === 'stuck-offline' && triggersDown) {
      realOutagesCaught += 1;
    }
  }

  return {
    name: profile.name,
    alertWindowSec,
    falseAlarms,
    realOutagesCaught,
  };
}

const realWorldTrace = [
  { label: '19:54 Wi-Fi PSM sleep', kind: 'wifi-sleep-blip', unreachableSec: 300 },
  { label: '20:01 ARP timeout blip', kind: 'wifi-sleep-blip', unreachableSec: 180 },
  { label: '20:20 Radio sleep blip', kind: 'wifi-sleep-blip', unreachableSec: 180 },
  { label: '02:15 Stuck orange LED', kind: 'stuck-offline', unreachableSec: 900 },
];

const naiveConfig = { name: 'Naive Default (3x20s)', maxRetries: 3, retryIntervalSec: 20, pingTimeoutSec: 2 };
const tunedConfig = { name: 'Tuned IoT Hub (6x60s)', maxRetries: 6, retryIntervalSec: 60, pingTimeoutSec: 5 };

const topic = generatePrivateTopic('smarthome-kuma');
console.log('=== 1. Private ntfy Topic Generator (48-bit random suffix) ===');
console.log(`Topic: ${topic}`);
console.log(`Test : curl -d "Smart Hub test alert" https://ntfy.sh/${topic}\n`);

console.log('=== 2. Naive vs. Tuned IoT Monitor Replay (4 Real Events) ===');
for (const cfg of [naiveConfig, tunedConfig]) {
  const res = evaluatePingMonitor(cfg, realWorldTrace);
  console.log(
    `${res.name} | alertWindow=${res.alertWindowSec}s | falseAlarms=${res.falseAlarms} | realOutagesCaught=${res.realOutagesCaught}/1`
  );
}
