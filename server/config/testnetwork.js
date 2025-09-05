// Test script to diagnose network connectivity issues
const https = require('https');
const dns = require('dns');
const { promisify } = require('util');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://xwudcgsrhtgfuackaqxr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3dWRjZ3NyaHRnZnVhY2thcXhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE4NTIyNTEsImV4cCI6MjA2NzQyODI1MX0.9WICS68eS0VPNeJGcve3ngQBdcIL3YhiUwKSrLT-njg';

// 1. DNS Resolution Test
async function testDns() {
  console.log('Testing DNS resolution...');
  try {
    const lookup = promisify(dns.lookup);
    const result = await lookup('xwudcgsrhtgfuackaqxr.supabase.co');
    console.log('✅ DNS resolution successful:', result);
    return true;
  } catch (error) {
    console.error('❌ DNS resolution failed:', error.message);
    console.log('  → Check your DNS settings or internet connection');
    return false;
  }
}

// 2. HTTPS Connection Test
async function testHttps() {
  console.log('\nTesting HTTPS connection...');
  return new Promise((resolve) => {
    const req = https.get(supabaseUrl, (res) => {
      console.log(`✅ HTTPS connection successful (Status: ${res.statusCode})`);
      res.on('data', () => {});
      res.on('end', () => resolve(true));
    });
    
    req.on('error', (error) => {
      console.error('❌ HTTPS connection failed:', error.message);
      if (error.code === 'ECONNREFUSED') {
        console.log('  → Port might be blocked by a firewall');
      } else if (error.code === 'ETIMEDOUT') {
        console.log('  → Connection timed out - check proxy settings or firewall');
      }
      resolve(false);
    });
    
    req.setTimeout(5000, () => {
      req.destroy(new Error('Request timeout'));
      console.error('❌ HTTPS connection timed out');
      console.log('  → Check your network speed or proxy settings');
      resolve(false);
    });
  });
}

// 3. Supabase API Test
async function testSupabaseApi() {
  console.log('\nTesting Supabase API connection...');
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const start = Date.now();
    const { error } = await supabase.from('_dummy_query_').select('*').limit(1).maybeSingle();
    const duration = Date.now() - start;
    
    if (error && error.code === 'PGRST116') {
      // This is actually good - it means we connected but the table doesn't exist
      console.log(`✅ Supabase API connection successful (${duration}ms)`);
      console.log('  → Received expected error for non-existent table');
      return true;
    } else if (error) {
      console.error('❌ Supabase API returned error:', error.message);
      return false;
    } else {
      console.log(`✅ Supabase API connection successful (${duration}ms)`);
      return true;
    }
  } catch (error) {
    console.error('❌ Supabase API connection failed:', error.message);
    if (error.message.includes('Failed to fetch')) {
      console.log('  → CORS or network issue detected');
    }
    return false;
  }
}

// Run all tests
async function runNetworkDiagnostics() {
  console.log('🔍 SUPABASE NETWORK DIAGNOSTICS 🔍\n');
  
  const dnsOk = await testDns();
  const httpsOk = await testHttps();
  const apiOk = await testSupabaseApi();
  
  console.log('\n📊 RESULTS SUMMARY:');
  console.log(`DNS Resolution: ${dnsOk ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`HTTPS Connection: ${httpsOk ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`Supabase API: ${apiOk ? '✅ PASS' : '❌ FAIL'}`);
  
  if (!dnsOk || !httpsOk || !apiOk) {
    console.log('\n🔧 RECOMMENDED ACTIONS:');
    if (!dnsOk) {
      console.log('- Check your internet connection');
      console.log('- Try using alternative DNS servers (e.g., 8.8.8.8, 1.1.1.1)');
    }
    if (!httpsOk) {
      console.log('- Check if port 443 is open in your firewall');
      console.log('- If using a corporate network, contact your IT department');
      console.log('- Try connecting through a different network (e.g., mobile hotspot)');
    }
    if (!apiOk) {
      console.log('- Verify your Supabase URL and API key');
      console.log('- Check if your network requires a proxy for HTTPS connections');
    }
  } else {
    console.log('\n✅ All network tests passed! The issue might be with your code or database permissions.');
  }
}

runNetworkDiagnostics();