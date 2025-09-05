// Save as test-fetch.js
const https = require('https');

const options = {
  hostname: 'xwudcgsrhtgfuackaqxr.supabase.co',
  port: 443,
  path: '/rest/v1/',
  method: 'GET',
  headers: {
    'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3dWRjZ3NyaHRnZnVhY2thcXhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4NTIyNTEsImV4cCI6MjA2NzQyODI1MX0.9WICS68eS0VPNeJGcve3ngQBdcIL3YhiUwKSrLT-njg'
  },
  timeout: 10000 // 10 seconds timeout
};

console.log('Starting HTTPS request...');
const req = https.request(options, (res) => {
  console.log(`Status Code: ${res.statusCode}`);
  console.log('Headers:', res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response Body:', data);
    console.log('Connection successful!');
  });
});

req.on('error', (error) => {
  console.error('Error:', error.message);
  if (error.code === 'ECONNRESET') {
    console.log('Connection was reset by the server or a firewall');
  } else if (error.code === 'ETIMEDOUT') {
    console.log('Connection timed out - likely a firewall or proxy issue');
  }
});

req.on('timeout', () => {
  console.log('Request timed out');
  req.destroy();
});

req.end();
console.log('Request sent, waiting for response...');