const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');

const app = express();
app.use(cors());
app.use(express.json());

// Firebase Admin Initialize
const serviceAccount = require('./service-account.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// Generate random 6-digit number
function generateRandomNumber() {
  return Math.floor(100000 + Math.random() * 900000);
}

// Generate Custom UID (DE + 6 random digits)
function generateCustomUid() {
  const randomNum = generateRandomNumber();
  return `DE${randomNum}`;
}

// Test API
app.get('/', (req, res) => {
  res.json({ message: 'Dark Arena Backend is Running!' });
});

// Custom UID Generation API
app.post('/api/generate-custom-uid', async (req, res) => {
  try {
    const { firebaseUid } = req.body;
    
    if (!firebaseUid) {
      return res.status(400).json({ error: 'firebaseUid is required' });
    }
    
    // Check if user already has custom UID
    const userDoc = await db.collection('users').doc(firebaseUid).get();
    
    if (userDoc.exists && userDoc.data().customUid) {
      return res.json({ customUid: userDoc.data().customUid });
    }
    
    // Generate new custom UID (DE + 6 random digits)
    let customUid = generateCustomUid();
    let isUnique = false;
    
    // Ensure UID is unique (max 3 attempts)
    for (let i = 0; i < 3; i++) {
      const existingDoc = await db.collection('users').where('customUid', '==', customUid).get();
      if (existingDoc.empty) {
        isUnique = true;
        break;
      }
      customUid = generateCustomUid();
    }
    
    if (!isUnique) {
      customUid = `DE${Date.now()}`.slice(-9);
    }
    
    // Save customUid to user's document
    await db.collection('users').doc(firebaseUid).set({
      customUid: customUid,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    
    res.json({ customUid: customUid });
    
  } catch (error) {
    console.error('Error generating custom UID:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});