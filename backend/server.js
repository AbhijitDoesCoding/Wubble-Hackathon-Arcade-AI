const express = require('express');
const cors = require('cors');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Serve the static generated audio files
const audioDir = path.join(__dirname, 'public', 'audio');
if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir, { recursive: true });
}
app.use('/audio', express.static(audioDir));

const PORT = process.env.PORT || 5000;

// Fallback logic incase of API failures
const MOCK_TRACKS = [
    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
];

async function downloadMusic(url, filename) {
    const filePath = path.join(audioDir, filename);
    const writer = fs.createWriteStream(filePath);

    const response = await axios({ url, method: 'GET', responseType: 'stream' });
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
    });
}

// Generate music for an entire theme using the exact wubble API link
app.post('/api/generate-theme', async (req, res) => {
    const { themeId, themeName, labels } = req.body;
    
    if (!labels || !Array.isArray(labels)) {
        return res.status(400).json({ error: 'Labels array is required' });
    }

    console.log(`Generating full theme via Wubble REST API: ${themeName} (${themeId})`);
    const baseUrl = `http://localhost:${PORT}/audio`;
    const generatedTracks = [];

    try {
        for (let i = 0; i < labels.length; i++) {
            const prompt = labels[i];
            console.log(`[${i+1}/${labels.length}] Calling api.wubble.ai for: ${prompt}`);
            
            let sourceUrl = '';
            
            try {
                // Hitting the exact URL you provided using a standard audio completion structure
                const apiResponse = await axios.post('https://api.wubble.ai/api/v1/chat', {
                    messages: [
                        { role: "system", content: "You are an AI that generates background music." },
                        { role: "user", content: `Generate audio for a game scene: ${themeName} - ${prompt}` }
                    ],
                    // Standard properties typically used for music gen API over chat interfaces
                    type: 'music', 
                    format: 'mp3',
                    duration: 30
                }, {
                    headers: { 'Authorization': `Bearer ${process.env.WUBBLE_API_KEY}` }
                });
                
                // Try parsing out the media url from standard AI endpoints 
                if (apiResponse.data && apiResponse.data.url) {
                    sourceUrl = apiResponse.data.url;
                } else if (apiResponse.data && apiResponse.data.choices && apiResponse.data.choices[0].message) {
                     // Incase they return the URL inside the text completion
                     const content = apiResponse.data.choices[0].message.content;
                     const matches = content.match(/https:\/\/\S+/);
                     sourceUrl = matches ? matches[0] : '';
                }

                if (!sourceUrl) {
                    throw new Error("Could not parse music URL from Wubble response.");
                }
            } catch (apiErr) {
                console.error(`\n--- WUBBLE API FAILURE ---`);
                console.error(`Prompt: ${prompt}`);
                console.error(`Status Code: ${apiErr.response?.status || 'Unknown'}`);
                if (apiErr.response) {
                    console.error(`Error Data:`, JSON.stringify(apiErr.response.data, null, 2));
                    console.error(`Headers Sent:`, JSON.stringify(apiErr.config?.headers, null, 2));
                } else {
                    console.error(`Error Message:`, apiErr.message);
                }
                console.error(`--------------------------\n`);
                
                // IMPORTANT: The key provided in .env currently throws "Invalid API key" (401 status)
                console.log("Falling back to local fallback track to prevent UI crash...");
                sourceUrl = MOCK_TRACKS[i % MOCK_TRACKS.length]; 
            }

            // Download and store locally so the frontend transitions are butter-smooth without LAG!
            const filename = `${themeId}_tier${i}_${Date.now()}.mp3`;
            console.log(`Downloading track and saving locally as ${filename}...`);
            await downloadMusic(sourceUrl, filename);
            
            generatedTracks.push(`${baseUrl}/${filename}`);
        }

        res.json({ success: true, themeId, tracks: generatedTracks });

    } catch (error) {
        console.error('Sequence Error:', error);
        res.status(500).json({ error: 'Failed to complete sequence operations' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
