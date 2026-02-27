/**
 * ElevenLabs TTS Integration
 * Generates natural voice audio from text
 */

const fs = require('fs');
const path = require('path');

const CACHE_DIR = path.join(__dirname, 'audio-cache');

// Ensure cache directory exists
if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

/**
 * Generate speech audio from text
 * @param {string} text - Text to convert to speech
 * @param {object} options - Generation options
 * @param {string} options.voice_id - ElevenLabs voice ID
 * @param {string} options.model_id - Model to use (default: eleven_turbo_v2_5)
 * @param {number} options.stability - Voice stability 0-1 (default: 0.5)
 * @param {number} options.similarity_boost - Similarity boost 0-1 (default: 0.75)
 * @returns {Promise<Buffer>} Audio data as Buffer
 */
async function generateSpeech(text, options = {}) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error('ELEVENLABS_API_KEY environment variable not set');
  }

  const {
    voice_id = '21m00Tcm4TlvDq8ikWAM', // Rachel
    model_id = 'eleven_turbo_v2_5',
    stability = 0.5,
    similarity_boost = 0.75
  } = options;

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voice_id}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Accept': 'audio/mpeg',
      'xi-api-key': apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      text,
      model_id,
      voice_settings: {
        stability,
        similarity_boost
      }
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs API error: ${error}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Generate speech and save to file
 * @param {string} text - Text to convert
 * @param {string} outputPath - Where to save the audio file
 * @param {object} options - Generation options (see generateSpeech)
 * @returns {Promise<string>} Path to saved file
 */
async function generateSpeechToFile(text, outputPath, options = {}) {
  const audioBuffer = await generateSpeech(text, options);
  fs.writeFileSync(outputPath, audioBuffer);
  return outputPath;
}

/**
 * Generate speech with caching
 * @param {string} text - Text to convert
 * @param {object} options - Generation options
 * @returns {Promise<{buffer: Buffer, path: string, cached: boolean}>}
 */
async function generateSpeechCached(text, options = {}) {
  // Create cache key from text + options
  const crypto = require('crypto');
  const cacheKey = crypto
    .createHash('md5')
    .update(JSON.stringify({ text, options }))
    .digest('hex');

  const cachePath = path.join(CACHE_DIR, `${cacheKey}.mp3`);

  // Check if cached
  if (fs.existsSync(cachePath)) {
    return {
      buffer: fs.readFileSync(cachePath),
      path: cachePath,
      cached: true
    };
  }

  // Generate new
  const buffer = await generateSpeech(text, options);
  fs.writeFileSync(cachePath, buffer);

  return {
    buffer,
    path: cachePath,
    cached: false
  };
}

/**
 * Get available voices from ElevenLabs
 * @returns {Promise<Array>} List of available voices
 */
async function getVoices() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error('ELEVENLABS_API_KEY environment variable not set');
  }

  const response = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: {
      'xi-api-key': apiKey
    }
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs API error: ${error}`);
  }

  const data = await response.json();
  return data.voices;
}

module.exports = {
  generateSpeech,
  generateSpeechToFile,
  generateSpeechCached,
  getVoices,
  CACHE_DIR
};
