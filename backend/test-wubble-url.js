const axios = require('axios');
require('dotenv').config();

const apiKey = process.env.WUBBLE_API_KEY;

async function testApi() {
    try {
        const response = await axios.post('https://api.wubble.ai/api/v1/chat', {
            prompt: "Generate an upbeat electronic music track",
        }, {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            }
        });
        console.log("Success! Data:");
        console.log(response.data);
    } catch (e) {
        console.error("Failed:", e.message);
        if (e.response) {
            console.error("Status:", e.response.status);
            console.error("Data:", e.response.data);
        }
    }
}
testApi();
