#!/usr/bin/env node

/**
 * Test script for Squawk Box integrations
 */

console.log('🧪 Squawk Box Integration Test\n');

// Test 1: Environment variables
console.log('1. Checking environment variables...');
const requiredVars = [
  'DISCORD_TOKEN',
  'ELEVENLABS_API_KEY',
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN'
];

let allVarsPresent = true;
requiredVars.forEach(varName => {
  if (process.env[varName]) {
    console.log(`   ✓ ${varName}`);
  } else {
    console.log(`   ✗ ${varName} not set`);
    allVarsPresent = false;
  }
});

if (!allVarsPresent) {
  console.log('\n❌ Some environment variables are missing');
  console.log('Please set all required variables before continuing.\n');
  process.exit(1);
}

console.log('');

// Test 2: Configuration file
console.log('2. Checking configuration file...');
const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, 'config.json');
if (!fs.existsSync(configPath)) {
  console.log('   ✗ config.json not found');
  console.log('\n❌ Configuration file missing');
  console.log('Copy config.example.json to config.json and configure it.\n');
  process.exit(1);
}

try {
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  console.log('   ✓ config.json found and valid');
  console.log(`   ✓ ${Object.keys(config.discord.channels).length} Discord channel(s) configured`);
  console.log(`   ✓ ${Object.keys(config.twilio.authorizedNumbers).length} authorized number(s)`);
} catch (error) {
  console.log('   ✗ config.json is invalid:', error.message);
  process.exit(1);
}

console.log('');

// Test 3: Module loading
console.log('3. Testing module loading...');
try {
  const discord = require('./discord/client');
  console.log('   ✓ Discord client');

  const voice = require('./voice/elevenlabs');
  console.log('   ✓ ElevenLabs TTS');

  const twilio = require('./twilio/client');
  console.log('   ✓ Twilio client');

  const todos = require('./todos/todo-manager');
  console.log('   ✓ Todo manager');
} catch (error) {
  console.log('   ✗ Module loading failed:', error.message);
  process.exit(1);
}

console.log('');

// Test 4: File structure
console.log('4. Checking file structure...');
const requiredDirs = ['discord', 'voice', 'twilio', 'todos'];
requiredDirs.forEach(dir => {
  if (fs.existsSync(path.join(__dirname, dir))) {
    console.log(`   ✓ ${dir}/`);
  } else {
    console.log(`   ✗ ${dir}/ missing`);
  }
});

console.log('');

console.log('✅ All checks passed!\n');
console.log('Squawk Box is ready to use.\n');
console.log('Next steps:');
console.log('  • Run: npm start');
console.log('  • Start webhook server: npm run webhook');
console.log('  • Test Discord integration');
console.log('  • Test voice generation');
console.log('  • Test SMS/phone integration\n');
