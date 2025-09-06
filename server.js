// Simple Express server for location sharing
const express = require('express');
const bodyParser = require('body-parser');

const cors = require('cors');
const app = express();
const PORT = 3000;

// Enable CORS for all origins (any device)
app.use(cors({ origin: true, credentials: true }));
app.use(bodyParser.json());

// In-memory storage for locations
let locations = [];

// Helper: upsert location by mobile
function upsertLocation(newLoc) {
    const idx = locations.findIndex(l => l.mobile === newLoc.mobile);
    if (idx !== -1) {
        locations[idx] = newLoc;
    } else {
        locations.push(newLoc);
    }
}

// Endpoint to receive location data
app.post('/share-location', (req, res) => {
    const { name, mobile, lat, lng } = req.body;
    if (!name || !mobile || typeof lat !== 'number' || typeof lng !== 'number') {
        return res.status(400).json({ error: 'Invalid data' });
    }
    upsertLocation({ name, mobile, lat, lng, time: new Date().toISOString() });
    res.json({ success: true });
});

// Password-protected endpoint to view all locations
app.post('/view-locations', (req, res) => {
	const { password } = req.body;
	if (password !== 'local') {
		return res.status(403).json({ error: 'Access denied' });
	}
	res.json({ locations });
});

app.listen(PORT, () => {
	console.log(`Server running on http://localhost:${PORT}`);
});
