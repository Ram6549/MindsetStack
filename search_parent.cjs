const fs = require('fs');
const path = require('path');

const parentLogPath = 'C:\\Users\\Ram62\\.gemini\\antigravity\\brain\\8e0d028b-534b-4990-8295-6c2fa4f6a491\\.system_generated\\logs\\transcript.jsonl';

function searchParentLog() {
  try {
    const content = fs.readFileSync(parentLogPath, 'utf8');
    const lines = content.split('\n');
    console.log(`Parent log has ${lines.length} lines.`);
    
    let count = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.trim()) continue;
      
      // Let's check if the line mentions the subagent IDs
      if (line.includes('158fa2de-6714-4bc4-a008-eafed5d402b3') || line.includes('63db306d-ca56-4617-a6cc-ff09dda20ce8')) {
        console.log(`Line ${i + 1} has subagent ID.`);
        // Print snippet of the line
        console.log(line.slice(0, 300) + '...');
        count++;
      }
    }
    console.log(`Found ${count} lines with subagent IDs in parent log.`);
  } catch (err) {
    console.error('Error reading parent log:', err);
  }
}

searchParentLog();
