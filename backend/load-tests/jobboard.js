import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const profiles = {
  smoke: {
    vus: 1,
    duration: '10s'
  },
  load: {
    stages: [
      { duration: '10s', target: 1 },
      { duration: '15s', target: 3 },
      { duration: '15s', target: 5 },
      { duration: '10s', target: 0 }
    ],
    startVUs: 0,
    gracefulRampDown: '3s'
  },
  stress: {
    stages: [
      { duration: '10s', target: 1 },
      { duration: '10s', target: 3 },
      { duration: '10s', target: 6 },
      { duration: '10s', target: 8 },
      { duration: '10s', target: 0 }
    ],
    startVUs: 0,
    gracefulRampDown: '3s'
  },
  spike: {
    stages: [
      { duration: '5s', target: 1 },
      { duration: '1s', target: 8 },
      { duration: '10s', target: 8 },
      { duration: '1s', target: 1 },
      { duration: '5s', target: 1 },
      { duration: '2s', target: 0 }
    ],
    startVUs: 0,
    gracefulRampDown: '2s'
  },
  soak: {
    vus: 3,
    duration: '60s'
  }
};

const profileName = __ENV.TEST_TYPE || 'smoke';
const profile = profiles[profileName];

if (!profile) {
  throw new Error(`Unknown TEST_TYPE "${profileName}". Use: ${Object.keys(profiles).join(', ')}`);
}

const baseUrl = (__ENV.BASE_URL || 'http://host.docker.internal:3000').replace(/\/$/, '');
const localUrlPattern = /^http:\/\/(localhost|127\.0\.0\.1|host\.docker\.internal)(:\d+)?$/i;

if (!localUrlPattern.test(baseUrl)) {
  throw new Error('BASE_URL must use HTTP and point to localhost or host.docker.internal');
}

const healthResponseTime = new Trend('health_response_time');
const jobsResponseTime = new Trend('jobs_response_time');

export const options = {
  scenarios: {
    [profileName]: {
      executor: profile.stages ? 'ramping-vus' : 'constant-vus',
      ...profile,
      exec: 'jobBoardReadOnly'
    }
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    http_req_duration: ['p(95)<2000'],
    health_response_time: ['p(95)<1000'],
    jobs_response_time: ['p(95)<2000']
  }
};

export function jobBoardReadOnly() {
  const checkHealth = (__ITER + __VU) % 2 === 0;
  const path = checkHealth ? '/health' : '/api/jobs';
  const response = http.get(`${baseUrl}${path}`, {
    tags: { endpoint: checkHealth ? 'health' : 'jobs' },
    timeout: '15s'
  });

  if (checkHealth) {
    healthResponseTime.add(response.timings.duration);
    check(response, { 'health endpoint returns 200': (res) => res.status === 200 });
  } else {
    jobsResponseTime.add(response.timings.duration);
    check(response, { 'jobs endpoint returns 200': (res) => res.status === 200 });
  }

  sleep(1);
}
