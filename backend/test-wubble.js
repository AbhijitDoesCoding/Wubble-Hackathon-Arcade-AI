const axios = require('axios');
require('dotenv').config();
axios.post('https://api.wubble.ai/v1/generate', { prompt: 'test' }, { headers: { Authorization: `Bearer ${process.env.WUBBLE_API_KEY}` } })
.then(res => console.log(res.data))
.catch(err => console.log('ERROR:', err.message, err.response?.data));
