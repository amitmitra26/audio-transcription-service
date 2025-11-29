(async () => {
  try {
    console.log('Attempting to dynamically import microsoft-cognitiveservices-speech-sdk...');
    const sdk = await import('microsoft-cognitiveservices-speech-sdk');
    if (sdk) {
      console.log('Azure Speech SDK loaded successfully.');
      // Print a couple of exported members if available
      console.log('Available exports:', Object.keys(sdk).slice(0, 10));
      process.exit(0);
    }
  } catch (err) {
    console.error('Failed to load Azure Speech SDK:', err.message || err);
    process.exit(2);
  }
})();
